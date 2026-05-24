const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  transactionReference: {
    type: String,
    required: true,
    unique: true
  },
  screenshotPath: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending"
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Admin"
  },
  verifiedAt: {
    type: Date
  },
  adminNote: {
    type: String,
    default: ""
  },
  retryCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("Payment", paymentSchema);
