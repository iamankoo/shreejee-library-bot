const mongoose = require("mongoose");
const config = require("../config");

async function connectDB() {
  try {
    await mongoose.connect(config.MONGODB_URI);
    console.log("✅ MongoDB Connected Successfully");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error);
    process.exit(1);
  }
}

module.exports = connectDB;