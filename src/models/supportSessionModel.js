const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  sender: {
    type: String, // 'student' or 'admin'
    required: true
  },
  content: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const supportSessionSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true
  },
  status: {
    type: String,
    enum: ["waiting", "active", "closed"],
    default: "waiting"
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Admin"
  },
  messages: [messageSchema],
  startedAt: {
    type: Date,
    default: Date.now
  },
  closedAt: {
    type: Date
  }
});

module.exports = mongoose.model("SupportSession", supportSessionSchema);
