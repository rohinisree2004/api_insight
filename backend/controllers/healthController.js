import { env } from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import { sendSuccess } from '../utils/response.js';

/**
 * GET /api/health
 * Reports backend availability and current MongoDB connection state.
 */
export function getHealth(_req, res) {
  const database = getDatabaseStatus();

  return sendSuccess(res, {
    service: 'api-insight-backend',
    status: 'ok',
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
  });
}
