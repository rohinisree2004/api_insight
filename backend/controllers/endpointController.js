import Endpoint, {
  MAX_INTERVAL_MINUTES,
  MIN_INTERVAL_MINUTES,
} from '../models/Endpoint.js';
import MonitorLog from '../models/MonitorLog.js';
import Project from '../models/Project.js';
import {
  computeNextCheckAt,
  runEndpointCheck,
} from '../services/monitorService.js';
import { findOwnedDocument } from '../utils/ownership.js';
import { sendError, sendSuccess } from '../utils/response.js';
import {
  sanitizeKeyValueEntries,
  sanitizeRequestBodyText,
} from '../utils/sanitizer.js';
import { parseAndValidateSchema } from '../utils/schemaValidator.js';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE']);

function validateHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return 'Endpoint URL is required.';
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Only http:// and https:// URLs are allowed.';
    }
    return null;
  } catch {
    return 'Please provide a valid http:// or https:// URL.';
  }
}

function validateIntervalMinutes(rawValue) {
  const num = Number(rawValue);
  if (
    !Number.isInteger(num) ||
    num < MIN_INTERVAL_MINUTES ||
    num > MAX_INTERVAL_MINUTES
  ) {
    return `Interval must be a whole number between ${MIN_INTERVAL_MINUTES} and ${MAX_INTERVAL_MINUTES} minutes.`;
  }
  return null;
}

/**
 * GET /api/endpoints
 * Lists all endpoints owned by the signed-in user (optionally filtered by projectId).
 */
export async function listEndpoints(req, res, next) {
  try {
    const filter = { owner: req.user.id };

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

    const endpoints = await Endpoint.find(filter)
      .populate('project', 'name')
      .sort({ createdAt: -1 });

    return sendSuccess(
      res,
      { endpoints: endpoints.map((ep) => ep.toJSON()) },
      200
    );
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/endpoints
 * Registers a new monitored endpoint under a user-owned project.
 */
export async function createEndpoint(req, res, next) {
  try {
    const projectId = req.body?.projectId;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const method = String(req.body?.method || 'GET').toUpperCase();
    const expectedStatus =
      req.body?.expectedStatus !== undefined
        ? Number(req.body.expectedStatus)
        : 200;
    const intervalMinutes =
      req.body?.intervalMinutes !== undefined
        ? Number(req.body.intervalMinutes)
        : 5;
    const timeoutMs =
      req.body?.timeoutMs !== undefined ? Number(req.body.timeoutMs) : 10000;
    const slowThresholdMs =
      req.body?.slowThresholdMs !== undefined
        ? Number(req.body.slowThresholdMs)
        : 1500;
    const enabled = req.body?.enabled !== false;

    if (!projectId) {
      return sendError(res, 'Project association (projectId) is required.', 400);
    }

    const projCheck = await findOwnedDocument(
      Project,
      projectId,
      req.user.id,
      'Project'
    );
    if (projCheck.error) {
      return sendError(res, projCheck.error, projCheck.statusCode);
    }

    if (name.length < 2 || name.length > 100) {
      return sendError(
        res,
        'Endpoint name must be between 2 and 100 characters.',
        400
      );
    }

    const urlErr = validateHttpUrl(url);
    if (urlErr) {
      return sendError(res, urlErr, 400);
    }

    if (!ALLOWED_METHODS.has(method)) {
      return sendError(
        res,
        'Method must be one of GET, POST, PUT, or DELETE.',
        400
      );
    }

    if (
      !Number.isInteger(expectedStatus) ||
      expectedStatus < 100 ||
      expectedStatus > 599
    ) {
      return sendError(
        res,
        'Expected status must be an HTTP code between 100 and 599.',
        400
      );
    }

    const intervalErr = validateIntervalMinutes(intervalMinutes);
    if (intervalErr) {
      return sendError(res, intervalErr, 400);
    }

    if (!Number.isFinite(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30000) {
      return sendError(res, 'Timeout must be between 1000 and 30000 ms.', 400);
    }

    if (
      !Number.isFinite(slowThresholdMs) ||
      slowThresholdMs < 100 ||
      slowThresholdMs > 30000
    ) {
      return sendError(
        res,
        'Slow threshold must be between 100 and 30000 ms.',
        400
      );
    }

    const schemaResult = parseAndValidateSchema(req.body?.responseSchema);
    if (schemaResult.error) {
      return sendError(res, schemaResult.error, 400);
    }

    const now = new Date();
    const endpoint = await Endpoint.create({
      owner: req.user.id,
      project: projCheck.doc._id,
      name,
      url,
      method,
      expectedStatus,
      intervalMinutes,
      timeoutMs,
      slowThresholdMs,
      headers: sanitizeKeyValueEntries(req.body?.headers),
      bodyText:
        method === 'GET'
          ? ''
          : sanitizeRequestBodyText(req.body?.bodyText ?? req.body?.body),
      responseSchema: schemaResult.schema,
      enabled,
      lastOutcome: enabled ? 'pending' : 'paused',
      nextCheckAt: enabled ? computeNextCheckAt(intervalMinutes, now) : null,
    });

    await endpoint.populate('project', 'name');
    return sendSuccess(res, { endpoint: endpoint.toJSON() }, 201);
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT/PATCH /api/endpoints/:id
 * Updates an owned endpoint configuration.
 */
export async function updateEndpoint(req, res, next) {
  try {
    const check = await findOwnedDocument(
      Endpoint,
      req.params.id,
      req.user.id,
      'Endpoint'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    const ep = check.doc;

    if (req.body?.projectId !== undefined) {
      const projCheck = await findOwnedDocument(
        Project,
        req.body.projectId,
        req.user.id,
        'Project'
      );
      if (projCheck.error) {
        return sendError(res, projCheck.error, projCheck.statusCode);
      }
      ep.project = projCheck.doc._id;
    }

    if (req.body?.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (name.length < 2 || name.length > 100) {
        return sendError(
          res,
          'Endpoint name must be between 2 and 100 characters.',
          400
        );
      }
      ep.name = name;
    }

    if (req.body?.url !== undefined) {
      const url = typeof req.body.url === 'string' ? req.body.url.trim() : '';
      const urlErr = validateHttpUrl(url);
      if (urlErr) {
        return sendError(res, urlErr, 400);
      }
      ep.url = url;
    }

    if (req.body?.method !== undefined) {
      const method = String(req.body.method).toUpperCase();
      if (!ALLOWED_METHODS.has(method)) {
        return sendError(
          res,
          'Method must be one of GET, POST, PUT, or DELETE.',
          400
        );
      }
      ep.method = method;
    }

    if (req.body?.expectedStatus !== undefined) {
      const expectedStatus = Number(req.body.expectedStatus);
      if (
        !Number.isInteger(expectedStatus) ||
        expectedStatus < 100 ||
        expectedStatus > 599
      ) {
        return sendError(
          res,
          'Expected status must be an HTTP code between 100 and 599.',
          400
        );
      }
      ep.expectedStatus = expectedStatus;
    }

    if (req.body?.intervalMinutes !== undefined) {
      const intervalErr = validateIntervalMinutes(req.body.intervalMinutes);
      if (intervalErr) {
        return sendError(res, intervalErr, 400);
      }
      ep.intervalMinutes = Number(req.body.intervalMinutes);
    }

    if (req.body?.timeoutMs !== undefined) {
      const timeoutMs = Number(req.body.timeoutMs);
      if (!Number.isFinite(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30000) {
        return sendError(res, 'Timeout must be between 1000 and 30000 ms.', 400);
      }
      ep.timeoutMs = timeoutMs;
    }

    if (req.body?.slowThresholdMs !== undefined) {
      const slowThresholdMs = Number(req.body.slowThresholdMs);
      if (
        !Number.isFinite(slowThresholdMs) ||
        slowThresholdMs < 100 ||
        slowThresholdMs > 30000
      ) {
        return sendError(
          res,
          'Slow threshold must be between 100 and 30000 ms.',
          400
        );
      }
      ep.slowThresholdMs = slowThresholdMs;
    }

    if (req.body?.headers !== undefined) {
      ep.headers = sanitizeKeyValueEntries(req.body.headers);
    }

    if (req.body?.bodyText !== undefined || req.body?.body !== undefined) {
      ep.bodyText =
        ep.method === 'GET'
          ? ''
          : sanitizeRequestBodyText(req.body?.bodyText ?? req.body?.body);
    }

    if (req.body?.responseSchema !== undefined) {
      const schemaResult = parseAndValidateSchema(req.body.responseSchema);
      if (schemaResult.error) {
        return sendError(res, schemaResult.error, 400);
      }
      ep.responseSchema = schemaResult.schema;
      if (!schemaResult.schema) {
        ep.lastSchemaValid = null;
        ep.lastSchemaError = '';
      }
    }

    if (req.body?.enabled !== undefined) {
      ep.enabled = Boolean(req.body.enabled);
    }

    if (!ep.enabled) {
      ep.nextCheckAt = null;
      ep.lastOutcome = 'paused';
    } else if (!ep.nextCheckAt || req.body?.intervalMinutes !== undefined || req.body?.enabled === true) {
      ep.nextCheckAt = computeNextCheckAt(ep.intervalMinutes, new Date());
      if (ep.lastOutcome === 'paused') {
        ep.lastOutcome = ep.lastCheckedAt ? 'healthy' : 'pending';
      }
    }

    await ep.save();
    await ep.populate('project', 'name');
    return sendSuccess(res, { endpoint: ep.toJSON() }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/endpoints/:id/toggle
 * Enables or disables an owned endpoint monitor.
 */
export async function toggleEndpoint(req, res, next) {
  try {
    const check = await findOwnedDocument(
      Endpoint,
      req.params.id,
      req.user.id,
      'Endpoint'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    const ep = check.doc;
    ep.enabled = !ep.enabled;

    if (ep.enabled) {
      ep.nextCheckAt = computeNextCheckAt(ep.intervalMinutes, new Date());
      ep.lastOutcome = ep.lastCheckedAt ? (ep.lastError ? 'failing' : 'healthy') : 'pending';
    } else {
      ep.nextCheckAt = null;
      ep.lastOutcome = 'paused';
    }

    await ep.save();
    await ep.populate('project', 'name');
    return sendSuccess(res, { endpoint: ep.toJSON() }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/endpoints/:id
 * Deletes an owned endpoint and its monitoring logs.
 */
export async function deleteEndpoint(req, res, next) {
  try {
    const check = await findOwnedDocument(
      Endpoint,
      req.params.id,
      req.user.id,
      'Endpoint'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    await MonitorLog.deleteMany({ endpoint: check.doc._id, owner: req.user.id });
    await check.doc.deleteOne();

    return sendSuccess(
      res,
      { message: 'Endpoint and its monitor logs deleted.', deletedId: req.params.id },
      200
    );
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/endpoints/:id/check
 * Runs an immediate manual health check for an owned endpoint.
 */
export async function checkEndpointNow(req, res, next) {
  try {
    const check = await findOwnedDocument(
      Endpoint,
      req.params.id,
      req.user.id,
      'Endpoint'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    const outcome = await runEndpointCheck(check.doc, { trigger: 'manual' });
    if (outcome.skipped) {
      return sendError(
        res,
        'A check for this endpoint is already running. Please wait a moment.',
        409
      );
    }

    return sendSuccess(
      res,
      { log: outcome.log, endpoint: outcome.endpoint },
      200
    );
  } catch (err) {
    return next(err);
  }
}
