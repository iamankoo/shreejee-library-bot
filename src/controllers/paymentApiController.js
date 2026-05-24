const Payment = require("../models/paymentModel");
const Student = require("../models/studentModel");
const { successResponse, errorResponse } = require("../utils/apiResponse");
const { broadcastQueue, addWithRetry } = require("../services/queueService");
const { getSock } = require("../services/whatsappService");
const logger = require("../utils/logger");

exports.getPendingPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ status: "pending" })
      .populate("studentId", "name mobile shift")
      .sort({ createdAt: -1 });
    return successResponse(res, "Pending payments retrieved", payments);
  } catch (err) {
    logger.error(`API Error (getPendingPayments): ${err.message}`);
    return errorResponse(res, "Failed to retrieve pending payments");
  }
};

exports.approvePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const payment = await Payment.findById(id).populate("studentId");
    if (!payment) return errorResponse(res, "Payment not found", 404);

    if (payment.status !== "pending") {
      return errorResponse(res, "Payment is already processed", 400);
    }

    payment.status = "approved";
    payment.adminNote = adminNote || "";
    payment.verifiedAt = new Date();
    // Assuming req.admin contains logged in admin info later
    // payment.verifiedBy = req.admin._id; 
    await payment.save();

    // Update student
    const student = payment.studentId;
    student.lastPaymentDone = new Date();
    // Advance due date by 1 month for simplicity
    if (student.feesDueDate) {
      const nextDue = new Date(student.feesDueDate);
      nextDue.setMonth(nextDue.getMonth() + 1);
      student.feesDueDate = nextDue;
    }
    await student.save();

    // Notify student
    const sock = getSock();
    if (sock) {
      const msg = `🎉 *Payment Approved!*\n\nDear ${student.name},\nYour payment of ₹${payment.amount} (Ref: ${payment.transactionReference}) has been verified successfully.\n\nThank you!`;
      await addWithRetry(broadcastQueue, async () => {
        return sock.sendMessage(`${student.mobile}@s.whatsapp.net`, { text: msg });
      }, 3, `Payment Approval to ${student.mobile}`);
    }

    logger.info(`Payment ${id} approved`);
    return successResponse(res, "Payment approved successfully", payment);
  } catch (err) {
    logger.error(`API Error (approvePayment): ${err.message}`);
    return errorResponse(res, "Failed to approve payment");
  }
};

exports.rejectPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNote } = req.body;

    const payment = await Payment.findById(id).populate("studentId");
    if (!payment) return errorResponse(res, "Payment not found", 404);

    payment.status = "rejected";
    payment.adminNote = adminNote || "Invalid screenshot or details mismatch";
    payment.verifiedAt = new Date();
    await payment.save();

    // Notify student
    const sock = getSock();
    if (sock) {
      const student = payment.studentId;
      const msg = `❌ *Payment Rejected*\n\nDear ${student.name},\nYour payment screenshot (Ref: ${payment.transactionReference}) was rejected by the admin.\n\n*Reason:* ${payment.adminNote}\n\nPlease reply with a valid screenshot or type *hi* to talk to admin.`;
      await addWithRetry(broadcastQueue, async () => {
        return sock.sendMessage(`${student.mobile}@s.whatsapp.net`, { text: msg });
      }, 3, `Payment Rejection to ${student.mobile}`);
    }

    logger.info(`Payment ${id} rejected`);
    return successResponse(res, "Payment rejected successfully", payment);
  } catch (err) {
    logger.error(`API Error (rejectPayment): ${err.message}`);
    return errorResponse(res, "Failed to reject payment");
  }
};
