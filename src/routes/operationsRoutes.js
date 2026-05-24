const express = require("express");
const router = express.Router();
const operationsController = require("../controllers/operationsApiController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

// All operational routes require superadmin role
router.use(protect, authorizeRoles("superadmin"));

router.post("/backup", operationsController.triggerBackup);
router.post("/queue/flush", operationsController.flushQueues);
router.post("/whatsapp/reconnect", operationsController.reconnectWhatsApp);
router.post("/analytics/snapshot", operationsController.regenerateAnalytics);

module.exports = router;
