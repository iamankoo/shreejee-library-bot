const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require("@whiskeysockets/baileys");
const P = require("pino");
const qrcode = require("qrcode-terminal");
const messageHandler = require("../controllers/whatsappController");
const logger = require("../utils/logger");

let sock;

async function startWhatsApp() {
  const { state, saveCreds } = await useMultiFileAuthState("sessions");

  sock = makeWASocket({
    auth: state,
    logger: P({ level: "silent" }),
    printQRInTerminal: false,
    browser: ["ShreeJee CRM", "Chrome", "1.0.0"],
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", (update) => {
    const { connection, lastDisconnect, qr } = update;
    
    if (qr) {
      console.log("📱 Please scan the QR code to connect WhatsApp:");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "close") {
      const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
      logger.warn(`WhatsApp Connection Closed. Reconnecting: ${shouldReconnect}`);
      if (shouldReconnect) {
        startWhatsApp();
      }
    } else if (connection === "open") {
      logger.info("✅ ShreeJee Library Bot Connected to WhatsApp!");
    }
  });

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    try {
      const { supportQueue } = require("./queueService"); // default incoming response queue
      await messageHandler.handleMessage(sock, msg, supportQueue);
    } catch (error) {
      logger.error(`Error handling message: ${error.message}`);
    }
  });
}

function getSock() {
  return sock;
}

module.exports = {
  startWhatsApp,
  getSock
};
