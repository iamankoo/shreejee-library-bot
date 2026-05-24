const mongoose = require("mongoose");

const reminderHistorySchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true
  },
  reminderType: {
    type: String,
    enum: ["2_days_before", "on_due_date", "2_days_after", "manual"],
    required: true
  },
  status: {
    type: String,
    enum: ["sent", "failed"],
    default: "sent"
  },
  errorMessage: {
    type: String,
    default: ""
  }
}, {
  timestamps: true
});

// Compound index to easily prevent duplicate automated reminders for the same month/cycle
// In a real system, you might want a cycle identifier, but for now we rely on the timestamp
// to check if a specific reminder type was sent recently.

module.exports = mongoose.model("ReminderHistory", reminderHistorySchema);
