const express = require("express");
const router = express.Router();
const analyticsController = require("../controllers/analyticsApiController");
const { protect } = require("../middleware/authMiddleware");

router.get("/dashboard", protect, analyticsController.getDashboardData);

module.exports = router;
