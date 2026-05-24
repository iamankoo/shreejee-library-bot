const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const connectDB = require("./src/database/db");
const config = require("./src/config");
const { startWhatsApp } = require("./src/services/whatsappService");
const { startSchedulers } = require("./src/scheduler/cronJobs");

// Initialize Express App
const app = express();

// Routes
const authRoutes = require("./src/routes/authRoutes");
const paymentRoutes = require("./src/routes/paymentRoutes");
const studentRoutes = require("./src/routes/studentRoutes");
const analyticsRoutes = require("./src/routes/analyticsRoutes");
const healthRoutes = require("./src/routes/healthRoutes");
const operationsRoutes = require("./src/routes/operationsRoutes");
const { errorResponse } = require("./src/utils/apiResponse");
const { protect } = require("./src/middleware/authMiddleware");
const path = require("path");

// Middleware
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per `window`
  message: "Too many requests from this IP, please try again later."
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // Limit auth attempts to 50
  message: "Too many login attempts, please try again later."
});

app.use(helmet());
app.use(cors({
  origin: [
    "http://localhost:3000",
    "https://shreejee-library-bot.vercel.app"
  ],
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/", globalLimiter);

// Mount API Routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/payments", protect, paymentRoutes);
app.use("/api/students", protect, studentRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/operations", operationsRoutes);

// Central Error Handling Middleware
app.use((err, req, res, next) => {
  console.error("Central Error Middleware:", err);
  return errorResponse(res, "Internal Server Error", 500, err.message);
});

// Start Server & Services
const http = require("http");
const fs = require("fs");
const { initSocket, getIo } = require("./src/services/socketGateway");
const { getSock } = require("./src/services/whatsappService");
const mongoose = require("mongoose");

function validateEnvironment() {
  const requiredEnv = ["PORT", "ENVIRONMENT", "JWT_SECRET", "ADMIN_PHONE", "UPI_ID", "MONGODB_URI"];
  const missing = requiredEnv.filter(env => !process.env[env]);
  if (missing.length > 0) {
    console.error(`❌ Startup Failed: Missing critical environment variables: ${missing.join(", ")}`);
    process.exit(1);
  }

  if (process.env.JWT_SECRET === "your_super_secure_random_string" || process.env.JWT_SECRET.length < 16) {
    console.warn("⚠️  WARNING: You are using a weak or default JWT_SECRET. Please change it in production.");
  }

  // Validate Directories
  const dirs = ["uploads", "uploads/payments", "sessions", "backups", "logs"];
  dirs.forEach(dir => {
    const dirPath = path.join(__dirname, dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`📁 Created required directory: ${dirPath}`);
    } else {
      try {
        fs.accessSync(dirPath, fs.constants.W_OK);
      } catch (e) {
        console.error(`❌ Startup Failed: Directory ${dirPath} is not writable.`);
        process.exit(1);
      }
    }
  });
}

let server;

async function bootstrap() {
  console.log("🚀 Starting ShreeJee Library CRM System...");

  // 0. Validate Env & Dirs
  validateEnvironment();

  // 1. Connect Database
  await connectDB();

  // 2. Create HTTP Server & Init Socket
  server = http.createServer(app);
  initSocket(server);

  // 3. Start WhatsApp Bot Engine
  await startWhatsApp();

  // 4. Start Node-Cron Schedulers
  startSchedulers();

  // 5. Start Express/HTTP Server
  server.listen(config.PORT, () => {
    console.log(`🌐 Server running on port ${config.PORT}`);
    console.log(`✅ Socket Gateway Initialized.`);
  });
}

// Graceful Shutdown Handler
async function gracefulShutdown(signal) {
  console.log(`\n🛑 Received ${signal}. Initiating graceful shutdown sequence...`);

  // 1. Stop HTTP Server (stops accepting new connections)
  if (server) {
    server.close(() => console.log("🔒 HTTP Server closed. No longer accepting connections."));
  }

  // 2. Close Sockets
  try {
    const io = getIo();
    if (io) {
      io.close();
      console.log("🔌 Socket.io Gateway closed.");
    }
  } catch(e) {}

  // 3. Close WhatsApp Session safely
  try {
    const sock = getSock();
    if (sock) {
      sock.ws.close();
      console.log("📱 WhatsApp Session closed safely.");
    }
  } catch(e) {}

  // 4. Close MongoDB Connection
  try {
    await mongoose.connection.close();
    console.log("💾 MongoDB connection closed.");
  } catch(e) {}

  console.log("✅ Graceful Shutdown complete. Exiting process.");
  process.exit(0);
}

// Global error handlers & Process Signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  console.error("❌ Uncaught Exception:", err);
  gracefulShutdown('uncaughtException');
});
process.on('unhandledRejection', (reason, promise) => {
  console.error("❌ Unhandled Rejection at:", promise, "reason:", reason);
  gracefulShutdown('unhandledRejection');
});

bootstrap();
