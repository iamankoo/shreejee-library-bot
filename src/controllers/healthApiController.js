const mongoose = require("mongoose");
const { getSock } = require("../services/whatsappService");
const { paymentQueue, broadcastQueue, supportQueue } = require("../services/queueService");
const { successResponse, errorResponse } = require("../utils/apiResponse");

exports.getRootHealth = (req, res) => {
  return successResponse(res, "System Operational", {
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage()
  });
};

exports.getDatabaseHealth = async (req, res) => {
  try {
    const state = mongoose.connection.readyState;
    const states = { 0: "Disconnected", 1: "Connected", 2: "Connecting", 3: "Disconnecting" };
    
    if (state !== 1) throw new Error("MongoDB not connected");

    return successResponse(res, "Database Operational", {
      status: states[state],
      host: mongoose.connection.host,
      name: mongoose.connection.name
    });
  } catch (err) {
    return errorResponse(res, "Database Error", 503, err.message);
  }
};

exports.getWhatsappHealth = (req, res) => {
  try {
    const sock = getSock();
    if (!sock) throw new Error("WhatsApp socket not initialized");
    
    return successResponse(res, "WhatsApp Connected", {
      user: sock.user?.id
    });
  } catch (err) {
    return errorResponse(res, "WhatsApp Error", 503, err.message);
  }
};

exports.getQueueMetrics = async (req, res) => {
  try {
    return successResponse(res, "Queue Metrics Retrieved", {
      paymentQueue: { size: paymentQueue.size, pending: paymentQueue.pending },
      broadcastQueue: { size: broadcastQueue.size, pending: broadcastQueue.pending },
      supportQueue: { size: supportQueue.size, pending: supportQueue.pending }
    });
  } catch (err) {
    return errorResponse(res, "Failed to retrieve queue metrics", 500, err.message);
  }
};

exports.getSystemMetrics = (req, res) => {
  const os = require('os');
  return successResponse(res, "System Metrics Retrieved", {
    freeMemory: os.freemem(),
    totalMemory: os.totalmem(),
    loadAvg: os.loadavg(),
    cpus: os.cpus().length
  });
};
