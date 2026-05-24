const Student = require("../models/studentModel");
const Payment = require("../models/paymentModel");
const ReminderHistory = require("../models/reminderHistoryModel");
const SupportSession = require("../models/supportSessionModel");
const AnalyticsSnapshot = require("../models/analyticsSnapshotModel");
const logger = require("../utils/logger");

class AnalyticsService {
  /**
   * Computes today's snapshot and saves it to the database.
   * This should be run nightly via cron.
   */
  async generateDailySnapshot() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Aggregations
      const totalStudents = await Student.countDocuments();
      const activeStudents = await Student.countDocuments({ isRegistered: true });
      
      const payments = await Payment.find({ status: "approved" });
      const totalRevenue = payments.reduce((acc, p) => acc + p.amount, 0);
      
      const pendingStudents = await Student.find({ isRegistered: true, feesDueDate: { $lt: new Date() } });
      const pendingDues = pendingStudents.reduce((acc, s) => acc + (s.feesAmount || 0), 0);

      const remindersSent = await ReminderHistory.countDocuments({
        createdAt: { $gte: today }
      });

      const supportSessions = await SupportSession.countDocuments({
        startedAt: { $gte: today }
      });

      const dayShift = await Student.countDocuments({ shift: "Day" });
      const nightShift = await Student.countDocuments({ shift: "Night" });

      const snapshot = await AnalyticsSnapshot.findOneAndUpdate(
        { date: today },
        {
          date: today,
          metrics: {
            totalStudents,
            activeStudents,
            totalRevenue,
            pendingDues,
            remindersSent,
            supportSessions,
            shiftDistribution: { day: dayShift, night: nightShift }
          }
        },
        { upsert: true, new: true }
      );

      logger.info(`Daily analytics snapshot generated for ${today.toDateString()}`);
      return snapshot;
    } catch (err) {
      logger.error(`Error generating analytics snapshot: ${err.message}`);
    }
  }

  /**
   * Fetches cached snapshots for the frontend chart views
   */
  async getDashboardMetrics() {
    const snapshots = await AnalyticsSnapshot.find().sort({ date: -1 }).limit(30);
    // Realtime current data could be overlaid here or just return the latest snapshot + fast counters
    
    return {
      historical: snapshots,
      latest: snapshots.length > 0 ? snapshots[0] : null
    };
  }
}

module.exports = new AnalyticsService();
