require("dotenv").config();

module.exports = {
  PORT: process.env.PORT || 3000,
  MONGODB_URI: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/shreejee-library",
  JWT_SECRET: process.env.JWT_SECRET || "fallback_secret_key_change_in_production",
  UPI_ID: process.env.UPI_ID || "shreejee@upi",
  ENVIRONMENT: process.env.NODE_ENV || "development",
  ADMIN_PHONE: process.env.ADMIN_PHONE || "919999999999",
};
