const pino = require("pino");

const transport = pino.transport({
  targets: [
    {
      target: 'pino/file',
      options: { destination: './system.log', mkdir: true }
    },
    {
      target: 'pino/file',
      level: 'error',
      options: { destination: './error.log', mkdir: true }
    }
  ]
});

// Create central logger
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  timestamp: pino.stdTimeFunctions.isoTime,
}, transport);

// Log to console in development
if (process.env.NODE_ENV !== 'production') {
  // Simple console fallback if not using pino-pretty
  const consoleLogger = {
    info: (msg, obj) => console.log(`[INFO] ${msg}`, obj || ""),
    error: (msg, obj) => console.error(`[ERROR] ${msg}`, obj || ""),
    warn: (msg, obj) => console.warn(`[WARN] ${msg}`, obj || ""),
    debug: (msg, obj) => console.debug(`[DEBUG] ${msg}`, obj || "")
  };
  module.exports = consoleLogger;
} else {
  module.exports = logger;
}
