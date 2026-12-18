import { logger } from '../utils/logger.js';

/**
 * Logs each HTTP request method, path, status code, and duration in milliseconds.
 */
export function requestLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    logger.info(
      `${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs} ms)`
    );
  });

  next();
}
