import Endpoint from '../models/Endpoint.js';
import MonitorLog from '../models/MonitorLog.js';
import Project from '../models/Project.js';
import { getSchedulerStatus } from '../jobs/monitorScheduler.js';
import { findOwnedDocument } from '../utils/ownership.js';
import { sendError, sendSuccess } from '../utils/response.js';

/**
 * GET /api/monitoring/logs
 * Lists MonitorLog entries owned by the signed-in user with optional filters.
 */
export async function listMonitorLogs(req, res, next) {
  try {
    const filter = { owner: req.user.id };

    if (req.query.endpointId) {
      const epCheck = await findOwnedDocument(
        Endpoint,
        req.query.endpointId,
        req.user.id,
        'Endpoint'
      );
      if (epCheck.error) {
        return sendError(res, epCheck.error, epCheck.statusCode);
      }
      filter.endpoint = req.query.endpointId;
    }

    if (req.query.projectId) {
      const projCheck = await findOwnedDocument(
        Project,
        req.query.projectId,
        req.user.id,
        'Project'
      );
      if (projCheck.error) {
        return sendError(res, projCheck.error, projCheck.statusCode);
      }
      filter.project = req.query.projectId;
    }

    if (req.query.success === 'true') {
      filter.success = true;
    } else if (req.query.success === 'false') {
      filter.success = false;
    }

    if (req.query.trigger === 'manual' || req.query.trigger === 'scheduled') {
      filter.trigger = req.query.trigger;
    }

    const parsedLimit = Number(req.query.limit);
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(Math.max(parsedLimit, 1), 200)
      : 50;

    const logs = await MonitorLog.find(filter)
      .populate('endpoint', 'name')
      .populate('project', 'name')
      .sort({ timestamp: -1 })
      .limit(limit);

    return sendSuccess(res, { logs: logs.map((log) => log.toJSON()) }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/monitoring/status
 * Returns live scheduler status plus counts for the signed-in user's endpoints.
 */
export async function getMonitoringStatus(req, res, next) {
  try {
    const [totalEndpoints, enabledEndpoints] = await Promise.all([
      Endpoint.countDocuments({ owner: req.user.id }),
      Endpoint.countDocuments({ owner: req.user.id, enabled: true }),
    ]);

    return sendSuccess(
      res,
      {
        scheduler: getSchedulerStatus(),
        counts: {
          totalEndpoints,
          enabledEndpoints,
          disabledEndpoints: totalEndpoints - enabledEndpoints,
        },
      },
      200
    );
  } catch (err) {
    return next(err);
  }
}
