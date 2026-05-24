const cron = require("node-cron");
const Student = require("../models/studentModel");
const ReminderHistory = require("../models/reminderHistoryModel");
const { getSock } = require("../services/whatsappService");
const { broadcastQueue, reminderQueue, addWithRetry } = require("../services/queueService");
const { getRandomQuote } = require("../utils/messageHelper");
const logger = require("../utils/logger");
const { SHIFTS } = require("../utils/constants");

// Helper to send messages safely via queue
async function broadcast(mobile, message) {
  const sock = getSock();
  if (!sock) return;
  const jid = `${mobile}@s.whatsapp.net`;
  await addWithRetry(broadcastQueue, async () => {
    return sock.sendMessage(jid, { text: message });
  }, 3, `Broadcast to ${mobile}`);
}

function startSchedulers() {
  // 1. Day Shift Good Morning (Runs daily at 6:00 AM)
  cron.schedule("0 6 * * *", async () => {
    console.log("⏰ Running Day Shift Morning Greetings");
    try {
      const students = await Student.find({ shift: SHIFTS.DAY, isRegistered: true });
      const quote = getRandomQuote();
      for (const student of students) {
        const msg = `☀️ *Good Morning ${student.name}!*\n\n"${quote}"\n\nHave a great study session today!`;
        await broadcast(student.mobile, msg);
      }
    } catch (err) {
      console.error("Cron Error:", err);
    }
  });

  // 2. Night Shift Good Evening (Runs daily at 6:00 PM)
  cron.schedule("0 18 * * *", async () => {
    console.log("⏰ Running Night Shift Evening Greetings");
    try {
      const students = await Student.find({ shift: SHIFTS.NIGHT, isRegistered: true });
      const quote = getRandomQuote();
      for (const student of students) {
        const msg = `🌙 *Good Evening ${student.name}!*\n\n"${quote}"\n\nStay focused and productive tonight!`;
        await broadcast(student.mobile, msg);
      }
    } catch (err) {
      console.error("Cron Error:", err);
    }
  });

  // Cron Lock
  let isReminderRunning = false;

  // 3. Fee Reminders Algorithm (Runs daily at 10:00 AM)
  cron.schedule("0 10 * * *", async () => {
    if (isReminderRunning) {
      logger.warn("⏰ Fee Reminder cron is already running. Skipping this iteration.");
      return;
    }
    isReminderRunning = true;
    logger.info("⏰ Running Fee Reminders");

    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const students = await Student.find({ isRegistered: true, feesDueDate: { $exists: true, $ne: null } });

      for (const student of students) {
        const dueDate = new Date(student.feesDueDate);
        dueDate.setHours(0, 0, 0, 0);

        const diffTime = Math.abs(dueDate - today);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const isPastDue = today > dueDate;

        let reminderType = null;
        let messageTemplate = "";

        if (!isPastDue && diffDays === 2) {
          reminderType = "2_days_before";
          messageTemplate = `🔔 *Fee Reminder*\n\nDear ${student.name},\nYour library fees of ₹${student.feesAmount} are due in 2 days on ${dueDate.toLocaleDateString()}.\n\nReply with *hi* to open the menu and pay your fees via UPI.`;
        } else if (diffDays === 0) {
          reminderType = "on_due_date";
          messageTemplate = `🚨 *Fee Due Today*\n\nDear ${student.name},\nYour library fees of ₹${student.feesAmount} are due TODAY.\n\nPlease pay your fees to ensure uninterrupted access. Reply with *hi* to pay.`;
        } else if (isPastDue && diffDays === 2) {
          reminderType = "2_days_after";
          messageTemplate = `⚠️ *URGENT: Fees Overdue*\n\nDear ${student.name},\nYour library fees of ₹${student.feesAmount} were due on ${dueDate.toLocaleDateString()} and are now OVERDUE.\n\nPlease clear your dues immediately. Reply with *hi* to pay.`;
        }

        if (reminderType) {
          // Check if already sent recently (within last 5 days) to prevent duplicates
          const fiveDaysAgo = new Date(today);
          fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

          const alreadySent = await ReminderHistory.findOne({
            studentId: student._id,
            reminderType: reminderType,
            createdAt: { $gte: fiveDaysAgo }
          });

          if (!alreadySent) {
            const sock = getSock();
            if (sock) {
              await addWithRetry(reminderQueue, async () => {
                await sock.sendMessage(`${student.mobile}@s.whatsapp.net`, { text: messageTemplate });
                await ReminderHistory.create({ studentId: student._id, reminderType, status: "sent" });
                logger.info(`✅ Reminder (${reminderType}) sent to ${student.mobile}`);
              }, 3, `Reminder ${reminderType} to ${student.mobile}`);
            }
          }
        }
      }
    } catch (err) {
      logger.error(`Cron Error (Fee Reminders): ${err.message}`);
    } finally {
      isReminderRunning = false;
    }
  });

  // 4. Analytics Snapshot (Runs daily at 11:55 PM)
  cron.schedule("55 23 * * *", async () => {
    logger.info("📊 Running Daily Analytics Snapshot");
    const analyticsService = require("../services/analytics.service");
    await analyticsService.generateDailySnapshot();
  });

  // 5. Automated Backup Script (Runs daily at 2:00 AM)
  cron.schedule("0 2 * * *", () => {
    logger.info("🗄️ Triggering Automated Backup Script");
    const { exec } = require("child_process");
    const path = require("path");
    
    const scriptPath = path.join(__dirname, "../../scripts/backup.sh");
    // Ensure the script is executable (only needed once, but safe to run)
    exec(`bash ${scriptPath}`, (error, stdout, stderr) => {
      if (error) {
        logger.error(`Backup script failed: ${error.message}`);
        return;
      }
      if (stderr) logger.warn(`Backup script warning: ${stderr}`);
      logger.info(`Backup execution complete:\n${stdout}`);
    });
  });

  logger.info("✅ Cron Schedulers Started");
}

module.exports = {
  startSchedulers
};
