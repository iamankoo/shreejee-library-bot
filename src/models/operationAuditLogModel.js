const mongoose = require("mongoose");

const operationAuditLogSchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Admin",
    required: true
  },
  operation: {
    type: String,
    enum: ["backup_triggered", "queue_flushed", "whatsapp_reconnected", "analytics_regenerated"],
    required: true
  },
  status: {
    type: String,
    enum: ["success", "failed", "pending"],
    default: "success"
  },
  details: {
    type: Object
  },
  ipAddress: {
    type: String
  }
}, { timestamps: true });

module.exports = mongoose.model("OperationAuditLog", operationAuditLogSchema);
