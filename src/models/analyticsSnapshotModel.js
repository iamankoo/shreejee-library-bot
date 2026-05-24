const mongoose = require("mongoose");

const analyticsSnapshotSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    unique: true
  },
  metrics: {
    totalStudents: Number,
    activeStudents: Number,
    totalRevenue: Number,
    pendingDues: Number,
    remindersSent: Number,
    supportSessions: Number,
    shiftDistribution: {
      day: Number,
      night: Number
    }
  }
}, { timestamps: true });

module.exports = mongoose.model("AnalyticsSnapshot", analyticsSnapshotSchema);
