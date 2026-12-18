import mongoose from 'mongoose';
import { env, getMongoUriIssue, isMongoUriConfigured } from './env.js';
import { logger } from '../utils/logger.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersAttached = false;

/**
 * Connects Mongoose to MongoDB Atlas using MONGO_URI from backend/.env.
 * Never logs the raw URI so database credentials stay private.
 */
export async function connectDB() {
  const issue = getMongoUriIssue();
  if (issue) {
    logger.warn(
      `${issue} Server is starting without a database connection.`
    );
    return false;
  }

  if (!listenersAttached) {
    mongoose.connection.on('connected', () => {
      logger.info(
        `MongoDB connected (host: ${mongoose.connection.host}, db: ${mongoose.connection.name})`
      );
    });

    mongoose.connection.on('error', (err) => {
      logger.error(`MongoDB connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    listenersAttached = true;
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (err) {
    logger.error(`Initial MongoDB connection failed: ${err.message}`);
    return false;
  }
}

/**
 * Closes the Mongoose connection cleanly during server shutdown.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Returns a safe, human-readable database status summary for /api/health.
 */
export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    state: READY_STATES[readyState] || 'unknown',
    readyState,
    configured: isMongoUriConfigured(),
  };
}
