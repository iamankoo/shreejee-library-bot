const express = require("express");
const router = express.Router();
const healthController = require("../controllers/healthApiController");
const { protect } = require("../middleware/authMiddleware");

// Public Root Health
router.get("/", healthController.getRootHealth);

// Protected Deep Health Checks
router.get("/database", protect, healthController.getDatabaseHealth);
router.get("/whatsapp", protect, healthController.getWhatsappHealth);
router.get("/queues", protect, healthController.getQueueMetrics);
router.get("/system", protect, healthController.getSystemMetrics);

module.exports = router;
