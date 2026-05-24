const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    default: ""
  },
  mobile: {
    type: String,
    unique: true,
    required: true
  },
  language: {
    type: String,
    default: "english"
  },
  shift: {
    type: String,
    enum: ["", "Day", "Night"],
    default: ""
  },
  feesAmount: {
    type: Number,
    default: 0
  },
  feesDueDate: {
    type: Date
  },
  lastPaymentDone: {
    type: Date
  },
  seatNumber: {
    type: String,
    default: ""
  },
  courseType: {
    type: String,
    default: ""
  },
  attendance: [{
    date: Date,
    status: String
  }],
  supportStatus: {
    type: String,
    enum: ["idle", "waiting", "active"],
    default: "idle"
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
  isRegistered: {
    type: Boolean,
    default: false
  },
  reminderStatus: {
    type: String,
    default: "pending"
  },
  paymentHistory: [{
    amount: Number,
    date: Date,
    method: String,
    status: String,
    screenshotPath: String
  }],
  // Field for WhatsApp conversational state management
  botState: {
    type: String,
    default: "START"
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Student", studentSchema);