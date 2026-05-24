const { default: PQueue } = require("p-queue");
const logger = require("../utils/logger");

// 1. Reminder Queue: Moderate concurrency
const reminderQueue = new PQueue({ concurrency: 1, interval: 2000, intervalCap: 1 });

// 2. Payment Queue: Higher priority, moderate rate
const paymentQueue = new PQueue({ concurrency: 1, interval: 1000, intervalCap: 1 });

// 3. Broadcast Queue: Lower priority, slower rate to avoid spam
const broadcastQueue = new PQueue({ concurrency: 1, interval: 3000, intervalCap: 1 });

// 4. Support Queue: Real-time, fast
const supportQueue = new PQueue({ concurrency: 1, interval: 500, intervalCap: 1 });

/**
 * Generic retry wrapper for queue tasks
 */
async function addWithRetry(queue, taskFn, maxRetries = 3, taskName = "Task") {
  return queue.add(async () => {
    let retries = 0;
    while (retries < maxRetries) {
      try {
        const result = await taskFn();
        logger.info(`${taskName} completed successfully.`);
        return result;
      } catch (error) {
        retries++;
        logger.warn(`${taskName} failed (Attempt ${retries}/${maxRetries}): ${error.message}`);
        if (retries >= maxRetries) {
          logger.error(`${taskName} ultimately failed after ${maxRetries} retries.`);
          throw error;
        }
        // Wait before retry (exponential backoff)
        await new Promise(res => setTimeout(res, 1000 * retries));
      }
    }
  });
}

module.exports = {
  reminderQueue,
  paymentQueue,
  broadcastQueue,
  supportQueue,
  addWithRetry
};
