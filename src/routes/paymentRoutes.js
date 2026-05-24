const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentApiController");

router.get("/pending", paymentController.getPendingPayments);
router.post("/approve/:id", paymentController.approvePayment);
router.post("/reject/:id", paymentController.rejectPayment);

module.exports = router;
