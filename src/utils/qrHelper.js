const qrcode = require("qrcode");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const config = require("../config");

/**
 * Generate a Dynamic UPI QR Code and save to disk temporarily
 * Format: upi://pay?pa=shreejee@upi&pn=ShreeJee Library&am={amount}&cu=INR&tr={transactionId}
 */
async function generatePaymentQR(amount, studentName) {
  const transactionId = uuidv4().replace(/-/g, "").substring(0, 12).toUpperCase(); // Short ref
  const upiId = config.UPI_ID;
  const payeeName = "ShreeJee Library";
  
  const upiString = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${amount}&cu=INR&tr=${transactionId}&tn=${encodeURIComponent('Fee Payment - ' + studentName)}`;

  const tempDir = path.join(__dirname, "../../uploads/temp");
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const filePath = path.join(tempDir, `qr_${transactionId}.png`);

  await qrcode.toFile(filePath, upiString, {
    color: {
      dark: "#000000",
      light: "#FFFFFF"
    },
    width: 400
  });

  return { filePath, transactionId, upiString };
}

module.exports = {
  generatePaymentQR
};
