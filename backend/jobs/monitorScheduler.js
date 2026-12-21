import cron from 'node-cron';
import mongoose from 'mongoose';
import Endpoint from '../models/Endpoint.js';
import { getInFlightCount, runEndpointCheck } from '../services/monitorService.js';
import { logger } from '../utils/logger.js';

let cronTask = null;
let startupTimer = null;
let tickInProgress = false;
let lastTickAt = null;
let totalTicks = 0;

/**
 * Finds all enabled endpoints whose nextCheckAt is due and runs their checks.
 */
export async function runSchedulerTick(options = {}) {
  if (mongoose.connection.readyState !== 1) {
    return { skipped: true, reason: 'db_disconnected', checkedCount: 0 };
  }

  if (tickInProgress) {
    return { skipped: true, reason: 'tick_in_progress', checkedCount: 0 };
  }

  tickInProgress = true;
  const now = new Date();
  let checkedCount = 0;

  try {
    const dueEndpoints = await Endpoint.find({
      enabled: true,
      $or: [{ nextCheckAt: { $lte: now } }, { nextCheckAt: null }],
    }).sort({ nextCheckAt: 1 });

    for (const endpoint of dueEndpoints) {
      const outcome = await runEndpointCheck(endpoint, {
        trigger: 'scheduled',
        ...options,
      });
      if (!outcome.skipped) {
        checkedCount += 1;
      }
    }

    lastTickAt = now;
    totalTicks += 1;

    return { skipped: false, checkedCount, dueFound: dueEndpoints.length };
  } finally {
    tickInProgress = false;
  }
}

/**
 * Starts the single singleton cron job (runs every minute) without duplicating jobs.
 */
export function startMonitorScheduler() {
  if (cronTask) {
    logger.warn('Monitor scheduler is already running; skipping duplicate start.');
    return { started: false, alreadyRunning: true };
  }

  cronTask = cron.schedule('* * * * *', () => {
    runSchedulerTick().catch((err) => {
      logger.error(`Scheduled monitor tick failed: ${err.message}`);
    });
  });

  startupTimer = setTimeout(() => {
    runSchedulerTick().catch((err) => {
      logger.error(`Initial startup monitor tick failed: ${err.message}`);
    });
  }, 3000);

  logger.info('Monitor scheduler started (cron: "* * * * *", every 1 minute).');
  return { started: true, alreadyRunning: false };
}

/**
 * Stops the cron job cleanly on server shutdown.
 */
export function stopMonitorScheduler() {
  if (startupTimer) {
    clearTimeout(startupTimer);
    startupTimer = null;
  }

  if (cronTask) {
    cronTask.stop();
    cronTask = null;
    logger.info('Monitor scheduler stopped.');
    return true;
  }

  return false;
}

/**
 * Returns live scheduler status for the Monitoring UI.
 */
export function getSchedulerStatus() {
  return {
    running: Boolean(cronTask),
    schedule: '* * * * *',
    tickInProgress,
    lastTickAt,
    totalTicks,
    activeChecksCount: getInFlightCount(),
    note: 'Scheduled checks run automatically only while this backend Node.js process is running.',
  };
}
