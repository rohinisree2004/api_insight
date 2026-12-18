import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { sendError } from '../utils/response.js';

/**
 * Handles requests to routes that do not exist.
 */
export function notFoundHandler(req, res) {
  return sendError(
    res,
    `Route not found: ${req.method} ${req.originalUrl}`,
    404
  );
}

/**
 * Centralized Express error handler. Hides stack traces outside development.
 */
export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  logger.error(
    `${req.method} ${req.originalUrl} failed (${statusCode}): ${err.message}`
  );

  const details =
    env.nodeEnv === 'development' && statusCode >= 500 ? err.stack : undefined;

  return sendError(
    res,
    err.message || 'Internal server error',
    statusCode,
    details
  );
}
