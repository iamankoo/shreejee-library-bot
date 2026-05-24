const { exec } = require("child_process");
const path = require("path");
const { getSock, startWhatsApp } = require("../services/whatsappService");
const { paymentQueue, broadcastQueue, supportQueue } = require("../services/queueService");
const analyticsService = require("../services/analytics.service");
const OperationAuditLog = require("../models/operationAuditLogModel");
const { successResponse, errorResponse } = require("../utils/apiResponse");
const logger = require("../utils/logger");
const { v4: uuidv4 } = require("uuid");

const createAuditLog = async (adminId, operation, status, details = {}, ipAddress) => {
  try {
    return await OperationAuditLog.create({
      adminId,
      operation,
      status,
      details: { ...details, executionId: uuidv4() },
      ipAddress
    });
  } catch (err) {
    logger.error(`Audit log failed: ${err.message}`);
  }
};

let isBackupRunning = false;
let isReconnectRunning = false;

exports.triggerBackup = async (req, res) => {
  if (isBackupRunning) return errorResponse(res, "A backup is already in progress", 409);
  
  isBackupRunning = true;
  const audit = await createAuditLog(req.admin._id, "backup_triggered", "pending", {}, req.ip);

  // Run async
  const scriptPath = path.join(__dirname, "../../scripts/backup.sh");
  exec(`bash ${scriptPath}`, async (error, stdout, stderr) => {
    isBackupRunning = false;
    if (error) {
      logger.error(`Manual backup failed: ${error.message}`);
      if (audit) { audit.status = "failed"; audit.details.error = error.message; await audit.save(); }
      return;
    }
    logger.info(`Manual backup complete:\n${stdout}`);
    if (audit) { audit.status = "success"; audit.details.stdout = stdout; await audit.save(); }
  });

  return successResponse(res, "Backup triggered asynchronously", { executionId: audit?.details?.executionId });
};

exports.flushQueues = async (req, res) => {
  try {
    // Note: p-queue clear() clears pending items but not currently executing items.
    const beforeStats = {
      payment: paymentQueue.size,
      broadcast: broadcastQueue.size,
      support: supportQueue.size
    };

    paymentQueue.clear();
    broadcastQueue.clear();
    supportQueue.clear();

    const afterStats = {
      payment: paymentQueue.size,
      broadcast: broadcastQueue.size,
      support: supportQueue.size
    };

    await createAuditLog(req.admin._id, "queue_flushed", "success", { beforeStats, afterStats }, req.ip);
    return successResponse(res, "Pending queues flushed successfully", { beforeStats, afterStats });
  } catch (err) {
    await createAuditLog(req.admin._id, "queue_flushed", "failed", { error: err.message }, req.ip);
    return errorResponse(res, "Failed to flush queues", 500, err.message);
  }
};

exports.reconnectWhatsApp = async (req, res) => {
  if (isReconnectRunning) return errorResponse(res, "A reconnect operation is already running", 409);
  
  isReconnectRunning = true;
  const audit = await createAuditLog(req.admin._id, "whatsapp_reconnected", "pending", {}, req.ip);
  
  try {
    logger.warn("Manual WhatsApp reconnect triggered...");
    const sock = getSock();
    if (sock) {
      sock.ws.close();
      logger.info("Closed existing socket.");
    }
    
    // Wait for clean closure
    setTimeout(async () => {
      await startWhatsApp();
      isReconnectRunning = false;
      if (audit) { audit.status = "success"; await audit.save(); }
      logger.info("WhatsApp reconnected manually.");
    }, 2000);

    return successResponse(res, "WhatsApp reconnect sequence initiated", { executionId: audit?.details?.executionId });
  } catch (err) {
    isReconnectRunning = false;
    if (audit) { audit.status = "failed"; audit.details.error = err.message; await audit.save(); }
    return errorResponse(res, "Failed to reconnect WhatsApp", 500, err.message);
  }
};

exports.regenerateAnalytics = async (req, res) => {
  try {
    const audit = await createAuditLog(req.admin._id, "analytics_regenerated", "pending", {}, req.ip);
    await analyticsService.generateDailySnapshot();
    if (audit) { audit.status = "success"; await audit.save(); }
    return successResponse(res, "Analytics regenerated successfully");
  } catch (err) {
    await createAuditLog(req.admin._id, "analytics_regenerated", "failed", { error: err.message }, req.ip);
    return errorResponse(res, "Failed to regenerate analytics", 500, err.message);
  }
};
