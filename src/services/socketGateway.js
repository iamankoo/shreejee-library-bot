const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const config = require("../config");
const logger = require("../utils/logger");
const SupportSession = require("../models/supportSessionModel");
const Student = require("../models/studentModel");
const { getSock } = require("./whatsappService");
const { supportQueue, addWithRetry } = require("./queueService");

let io;

function initSocket(server) {
  io = new Server(server, {
    cors: {
      origin: "http://localhost:3001",
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  // Socket Authentication Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication error"));
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET);
      socket.adminId = decoded.id;
      next();
    } catch (err) {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", (socket) => {
    logger.info(`Admin socket connected: ${socket.adminId}`);
    socket.join("admins");

    // Admin joins a specific student's support session
    socket.on("support:join", async (data) => {
      const { sessionId } = data;
      socket.join(`session_${sessionId}`);
      
      try {
        const session = await SupportSession.findById(sessionId);
        if (session && session.status === "waiting") {
          session.status = "active";
          session.adminId = socket.adminId;
          await session.save();
          io.to("admins").emit("support:updated", session);
        }
      } catch (err) {
        logger.error(`Error joining session: ${err.message}`);
      }
    });

    // Admin sends a message to student via WhatsApp
    socket.on("support:message", async (data) => {
      const { sessionId, text } = data;
      try {
        const session = await SupportSession.findById(sessionId).populate("studentId");
        if (!session || session.status !== "active") return;

        // Save to DB
        session.messages.push({ sender: "admin", content: text });
        await session.save();

        // Broadcast to other admins viewing the session
        io.to(`session_${sessionId}`).emit("support:message_received", {
          sessionId,
          message: session.messages[session.messages.length - 1]
        });

        // Send via WhatsApp
        const sock = getSock();
        if (sock) {
          await addWithRetry(supportQueue, async () => {
            return sock.sendMessage(`${session.studentId.mobile}@s.whatsapp.net`, { text });
          }, 3, `Support Reply to ${session.studentId.mobile}`);
        }
      } catch (err) {
        logger.error(`Error sending support message: ${err.message}`);
      }
    });

    // Admin resolves/closes the session
    socket.on("support:end", async (data) => {
      const { sessionId } = data;
      try {
        const session = await SupportSession.findById(sessionId).populate("studentId");
        if (session) {
          session.status = "closed";
          session.closedAt = new Date();
          await session.save();

          io.to("admins").emit("support:updated", session);
          io.to(`session_${sessionId}`).emit("support:ended", sessionId);
          socket.leave(`session_${sessionId}`);

          // Notify student
          const sock = getSock();
          if (sock) {
             await addWithRetry(supportQueue, async () => {
              return sock.sendMessage(`${session.studentId.mobile}@s.whatsapp.net`, { 
                text: "✅ The admin has closed this support session. Reply with *hi* to open the menu." 
              });
            }, 3, `End Session ${session.studentId.mobile}`);
          }
        }
      } catch (err) {
        logger.error(`Error closing session: ${err.message}`);
      }
    });

    socket.on("disconnect", () => {
      logger.info(`Admin socket disconnected: ${socket.adminId}`);
    });
  });

  return io;
}

function getIo() {
  if (!io) throw new Error("Socket.io not initialized!");
  return io;
}

module.exports = {
  initSocket,
  getIo
};
