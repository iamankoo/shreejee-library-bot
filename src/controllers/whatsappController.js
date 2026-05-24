const { downloadMediaMessage } = require("@whiskeysockets/baileys");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const Student = require("../models/studentModel");
const Payment = require("../models/paymentModel");
const SupportSession = require("../models/supportSessionModel");
const config = require("../config");
const logger = require("../utils/logger");
const { BOT_STATES, LANGUAGES, SHIFTS } = require("../utils/constants");
const { getRandomQuote, createListMenu, createButtonMenu } = require("../utils/messageHelper");
//const { generatePaymentQR } = require("../utils/qrHelper");
const { paymentQueue, broadcastQueue, addWithRetry } = require("../services/queueService");

const sessionCache = new Map();

async function sendMsg(sock, to, content, queue) {
  return addWithRetry(queue, async () => {
    await sock.presenceSubscribe(to);
    await sock.sendPresenceUpdate("composing", to);
    await new Promise((resolve) => setTimeout(resolve, 500));
    await sock.sendPresenceUpdate("paused", to);
    return sock.sendMessage(to, content);
  }, 3, `SendMsg to ${to}`);
}

async function handleMessage(sock, msg, queue) {
  const sender = msg.key.remoteJid;
  const mobile = sender.split("@")[0];

  let text = "";
  const messageType = Object.keys(msg.message || {})[0];

  if (messageType === "conversation") {
    text = msg.message.conversation;
  } else if (messageType === "extendedTextMessage") {
    text = msg.message.extendedTextMessage.text;
  } else if (messageType === "imageMessage") {
    // Handled specifically for screenshots below
    text = "image_upload";
  } else {
    return;
  }

  text = text.trim();

  let student = await Student.findOne({ mobile });
  let session = sessionCache.get(mobile);

  if (!student) {
    student = await Student.create({ mobile, botState: BOT_STATES.START });
    session = { botState: BOT_STATES.START, optionsMap: {} };
    sessionCache.set(mobile, session);
    logger.info(`New Student Record Created: ${mobile}`);
  } else if (!session) {
    session = { botState: student.botState, optionsMap: {} };
    sessionCache.set(mobile, session);
  }

  // Handle image upload (Payment Screenshot)
  if (messageType === "imageMessage") {
    await handleImageUpload(sock, msg, sender, student, queue);
    return;
  }

  // Handle Restart
  if (text.toLowerCase() === "hi" || text.toLowerCase() === "hello") {
    if (!student.isRegistered) {
      session.botState = BOT_STATES.START;
    } else {
      session.botState = BOT_STATES.REGISTERED;
      const quote = getRandomQuote();
      const greetingText = `📚 *Welcome Back to ShreeJee Library, ${student.name || ""}!*\n\n"${quote}"`;
      await sendMsg(sock, sender, { text: greetingText }, queue);
    }
  }

  // Route based on state
  switch (session.botState) {
    case BOT_STATES.START:
    case BOT_STATES.AWAITING_LANGUAGE:
      await handleLanguageSelection(sock, sender, text, student, session, queue);
      break;
    case BOT_STATES.AWAITING_NAME:
      await handleNameInput(sock, sender, text, student, session, queue);
      break;
    case BOT_STATES.AWAITING_SHIFT:
      await handleShiftSelection(sock, sender, text, student, session, queue);
      break;
    case BOT_STATES.AWAITING_COURSE:
      await handleCourseInput(sock, sender, text, student, session, queue);
      break;
    case BOT_STATES.REGISTERED:
      await handleMainMenu(sock, sender, text, student, session, queue);
      break;
    case BOT_STATES.SUPPORT_ACTIVE:
      await handleSupportSession(sock, sender, text, student, session, queue);
      break;
    default:
      session.botState = BOT_STATES.START;
      await handleLanguageSelection(sock, sender, "hi", student, session, queue);
  }

  student.botState = session.botState;
  await student.save();
}

/** State Handlers */
async function handleLanguageSelection(sock, sender, text, student, session, queue) {
  if (session.botState === BOT_STATES.START) {
    const { text: menuText, optionsMap } = createButtonMenu(
      "📚 *Welcome to ShreeJee Library Registration*\n\nPlease choose your preferred language:",
      "Language / भाषा",
      [
        { buttonId: "lang_en", buttonText: { displayText: "English" } },
        { buttonId: "lang_hi", buttonText: { displayText: "हिंदी" } },
        { buttonId: "lang_hin", buttonText: { displayText: "Hinglish" } }
      ]
    );
    session.optionsMap = optionsMap;
    session.botState = BOT_STATES.AWAITING_LANGUAGE;
    await sendMsg(sock, sender, { text: menuText }, queue);
    return;
  }

  const selectedId = session.optionsMap[text];
  if (selectedId === "lang_en") student.language = LANGUAGES.ENGLISH;
  else if (selectedId === "lang_hi") student.language = LANGUAGES.HINDI;
  else if (selectedId === "lang_hin") student.language = LANGUAGES.HINGLISH;
  else {
    await sendMsg(sock, sender, { text: "❌ Invalid choice. Please reply with 1, 2, or 3." }, queue);
    return;
  }

  session.botState = BOT_STATES.AWAITING_NAME;
  await sendMsg(sock, sender, { text: "✅ Language saved!\n\nPlease enter your *Full Name*:" }, queue);
}

async function handleNameInput(sock, sender, text, student, session, queue) {
  if (text.length < 3) {
    await sendMsg(sock, sender, { text: "❌ Please enter a valid name (at least 3 characters)." }, queue);
    return;
  }
  student.name = text;

  const { text: menuText, optionsMap } = createButtonMenu(
    `Great, ${student.name}!\nWhich shift do you prefer?`,
    "Select Shift",
    [
      { buttonId: "shift_day", buttonText: { displayText: "☀️ Day Shift" } },
      { buttonId: "shift_night", buttonText: { displayText: "🌙 Night Shift" } }
    ]
  );
  
  session.optionsMap = optionsMap;
  session.botState = BOT_STATES.AWAITING_SHIFT;
  await sendMsg(sock, sender, { text: menuText }, queue);
}

async function handleShiftSelection(sock, sender, text, student, session, queue) {
  const selectedId = session.optionsMap[text];
  if (selectedId === "shift_day") student.shift = SHIFTS.DAY;
  else if (selectedId === "shift_night") student.shift = SHIFTS.NIGHT;
  else {
    await sendMsg(sock, sender, { text: "❌ Invalid choice. Please reply with 1 or 2." }, queue);
    return;
  }

  session.botState = BOT_STATES.AWAITING_COURSE;
  await sendMsg(sock, sender, { text: "✅ Shift saved!\n\nWhich exam are you preparing for? (e.g., UPSC, JEE, NEET)" }, queue);
}

async function handleCourseInput(sock, sender, text, student, session, queue) {
  student.courseType = text;
  student.isRegistered = true;
  session.botState = BOT_STATES.REGISTERED;

  await sendMsg(sock, sender, { text: "🎉 Registration Complete! Welcome aboard.\nType *hi* anytime to see the Main Menu." }, queue);
  await handleMainMenu(sock, sender, "show_menu", student, session, queue);
}

async function handleMainMenu(sock, sender, text, student, session, queue) {
  if (text !== "show_menu" && session.optionsMap && session.optionsMap[text]) {
    const actionId = session.optionsMap[text];
    await handleMenuAction(sock, sender, actionId, student, session, queue);
    return;
  }

  const { text: menuText, optionsMap } = createListMenu(
    "ShreeJee Library Main Menu",
    "How can we help you today?",
    "View Options",
    [{
      title: "Services",
      rows: [
        { id: "menu_fees_info", title: "My Fees Info" },
        { id: "menu_pay_fees", title: "Pay Fees" },
        { id: "menu_timings", title: "Library Timings" },
        { id: "menu_seat_info", title: "Seat Info" },
        { id: "menu_support", title: "Talk To Admin" },
      ]
    }]
  );

  session.optionsMap = optionsMap;
  await sendMsg(sock, sender, { text: menuText }, queue);
}

async function handleMenuAction(sock, sender, actionId, student, session, queue) {
  switch (actionId) {
    case "menu_fees_info":
      await sendMsg(sock, sender, { text: `💰 *Fees Info*\n\nDue Date: ${student.feesDueDate ? new Date(student.feesDueDate).toLocaleDateString() : 'Not Set'}\nAmount: ₹${student.feesAmount}` }, queue);
      break;
    case "menu_pay_fees":

      await sendMsg(sock, sender, {
        image: {
          url: "./uploads/payments/shreejee-upi.png"
        },
        caption:
`🏛️ *ShreeJee Library Fee Payment*

💳 UPI ID:
${config.UPI_ID}

💰 Amount:
₹${student.feesAmount}

📸 After payment please upload screenshot for verification.

✅ Your payment will be verified shortly by admin.

Thank you 🙏`
      }, paymentQueue);

      break;
    case "menu_timings":
      await sendMsg(sock, sender, { text: `⏰ *Library Timings*\n\nDay Shift: 6:00 AM - 6:00 PM\nNight Shift: 6:00 PM - 6:00 AM` }, queue);
      break;
    case "menu_seat_info":
      await sendMsg(sock, sender, { text: `🪑 *Seat Info*\n\nYour reserved seat number is: *${student.seatNumber || 'Not Assigned'}*` }, queue);
      break;
    case "menu_support":
      session.botState = BOT_STATES.SUPPORT_ACTIVE;
      student.supportStatus = "waiting";
      
      const supSession = await SupportSession.create({ studentId: student._id, status: "waiting" });
      
      try {
        const { getIo } = require("../services/socketGateway");
        const populatedSession = await SupportSession.findById(supSession._id).populate("studentId");
        getIo().to("admins").emit("admin:new_request", populatedSession);
      } catch(e) {}
      
      await sendMsg(sock, sender, { text: `👨‍💻 You are now waiting for Admin support. An admin will connect with you shortly.\n\nType *END* to exit support chat.` }, queue);
      break;
    default:
      await sendMsg(sock, sender, { text: "❌ Unknown action." }, queue);
  }
}

/** Handles Incoming Image Messages (Payment Screenshots) */
async function handleImageUpload(sock, msg, sender, student, queue) {
  try {
    // Strict MIME Type Verification
    const mime = msg.message?.imageMessage?.mimetype;
    if (!mime || (!mime.includes("image/jpeg") && !mime.includes("image/png"))) {
      await sendMsg(sock, sender, { text: "❌ Invalid file type. Please upload a valid JPG or PNG screenshot." }, queue);
      return;
    }

    const buffer = await downloadMediaMessage(msg, "buffer", { }, { logger: require('pino')({ level: 'silent' }) });
    
    // Prevent files > 5MB
    if (buffer.length > 5 * 1024 * 1024) {
      await sendMsg(sock, sender, { text: "❌ Image is too large. Please upload an image under 5MB." }, queue);
      return;
    }

    const ext = "jpg"; // default for whatsapp images
    const fileName = `${uuidv4()}.${ext}`;
    const studentDir = path.join(__dirname, `../../uploads/payments/${student.mobile}`);
    
    if (!fs.existsSync(studentDir)) {
      fs.mkdirSync(studentDir, { recursive: true });
    }

    const filePath = path.join(studentDir, fileName);
    fs.writeFileSync(filePath, buffer);
    logger.info(`Screenshot saved for ${student.mobile} at ${filePath}`);

    // Create Payment Record
    const transactionReference = `TXN-${uuidv4().substring(0,8).toUpperCase()}`;
    const payment = await Payment.create({
      studentId: student._id,
      amount: student.feesAmount || 0,
      transactionReference,
      screenshotPath: `/uploads/payments/${student.mobile}/${fileName}`,
      status: "pending"
    });

    await sendMsg(sock, sender, { text: `✅ *Payment Screenshot Received!*\n\nTransaction Ref: ${transactionReference}\n\nOur admin team will verify it shortly. You will receive a confirmation message once approved.` }, queue);

    // Auto-forward to Admin
    const adminJid = `${config.ADMIN_PHONE}@s.whatsapp.net`;
    const adminCaption = `🚨 *New Payment Verification*\n\nStudent: ${student.name}\nMobile: ${student.mobile}\nAmount: ₹${payment.amount}\nRef: ${transactionReference}\n\nPlease review in the Admin Dashboard.`;
    
    await sendMsg(sock, adminJid, {
      image: { url: filePath },
      caption: adminCaption
    }, broadcastQueue);

  } catch (error) {
    logger.error(`Failed to handle image upload: ${error.message}`);
    await sendMsg(sock, sender, { text: "❌ Failed to process screenshot. Please try again or contact Admin." }, queue);
  }
}

async function handleSupportSession(sock, sender, text, student, session, queue) {
  if (text.trim().toLowerCase() === "end") {
    session.botState = BOT_STATES.REGISTERED;
    student.supportStatus = "idle";
    
    const activeSession = await SupportSession.findOne({ studentId: student._id, status: { $in: ["waiting", "active"] } });
    if (activeSession) {
      activeSession.status = "closed";
      activeSession.closedAt = new Date();
      await activeSession.save();
      
      try {
        const { getIo } = require("../services/socketGateway");
        getIo().to("admins").emit("support:updated", activeSession);
      } catch(e) {}
    }
    
    await sendMsg(sock, sender, { text: "✅ Support session ended. Reply *hi* to open the main menu." }, queue);
    return;
  }

  // Forward message to Socket.io
  const activeSession = await SupportSession.findOne({ studentId: student._id, status: { $in: ["waiting", "active"] } });
  if (activeSession) {
    activeSession.messages.push({ sender: "student", content: text });
    await activeSession.save();
    
    try {
      const { getIo } = require("../services/socketGateway");
      getIo().to(`session_${activeSession._id}`).emit("support:message_received", {
        sessionId: activeSession._id,
        message: activeSession.messages[activeSession.messages.length - 1]
      });
    } catch(e) {}
  }
}

module.exports = {
  handleMessage
};
