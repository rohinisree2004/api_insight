import Project from '../models/Project.js';
import SavedRequest from '../models/SavedRequest.js';
import { executeExternalRequest } from '../services/requestExecutor.js';
import { recordRequestHistory } from '../services/historyService.js';
import { findOwnedDocument } from '../utils/ownership.js';
import { sendError, sendSuccess } from '../utils/response.js';
import {
  sanitizeAuthConfig,
  sanitizeKeyValueEntries,
  sanitizeRequestBodyText,
} from '../utils/sanitizer.js';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE']);

function validateTemplateUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return 'URL is required.';
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Only http:// and https:// URLs can be saved.';
    }
    return null;
  } catch {
    return 'Please provide a valid http:// or https:// URL.';
  }
}

/**
 * GET /api/saved-requests
 * Lists saved requests owned by the signed-in user (filterable by projectId and search q).
 */
export async function listSavedRequests(req, res, next) {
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

    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const escaped = req.query.q
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { url: regex }];
    }

    const items = await SavedRequest.find(filter)
      .populate('project', 'name')
      .sort({ updatedAt: -1 });

    return sendSuccess(
      res,
      { savedRequests: items.map((item) => item.toJSON()) },
      200
    );
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/saved-requests
 * Saves a sanitized request template linked to a user-owned project.
 */
export async function createSavedRequest(req, res, next) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const projectId = req.body?.projectId;
    const method = String(req.body?.method || 'GET').toUpperCase();
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';

    if (name.length < 2 || name.length > 100) {
      return sendError(
        res,
        'Saved request name must be between 2 and 100 characters.',
        400
      );
    }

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

    if (!ALLOWED_METHODS.has(method)) {
      return sendError(
        res,
        'Method must be one of GET, POST, PUT, or DELETE.',
        400
      );
    }

    const urlError = validateTemplateUrl(url);
    if (urlError) {
      return sendError(res, urlError, 400);
    }

    const saved = await SavedRequest.create({
      owner: req.user.id,
      project: projCheck.doc._id,
      name,
      method,
      url,
      queryParams: sanitizeKeyValueEntries(req.body?.queryParams),
      headers: sanitizeKeyValueEntries(req.body?.headers),
      auth: sanitizeAuthConfig(req.body?.auth),
      bodyText:
        method === 'GET' ? '' : sanitizeRequestBodyText(req.body?.body ?? req.body?.bodyText),
    });

    await saved.populate('project', 'name');
    return sendSuccess(res, { savedRequest: saved.toJSON() }, 201);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/saved-requests/:id
 * Returns one saved request template owned by the signed-in user.
 */
export async function getSavedRequestById(req, res, next) {
  try {
    const check = await findOwnedDocument(
      SavedRequest,
      req.params.id,
      req.user.id,
      'Saved request'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    await check.doc.populate('project', 'name');
    return sendSuccess(res, { savedRequest: check.doc.toJSON() }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT/PATCH /api/saved-requests/:id
 * Renames or updates a saved request owned by the signed-in user.
 */
export async function updateSavedRequest(req, res, next) {
  try {
    const check = await findOwnedDocument(
      SavedRequest,
      req.params.id,
      req.user.id,
      'Saved request'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    const saved = check.doc;

    if (req.body?.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (name.length < 2 || name.length > 100) {
        return sendError(
          res,
          'Saved request name must be between 2 and 100 characters.',
          400
        );
      }
      saved.name = name;
    }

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
      saved.project = projCheck.doc._id;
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
      saved.method = method;
    }

    if (req.body?.url !== undefined) {
      const url = typeof req.body.url === 'string' ? req.body.url.trim() : '';
      const urlError = validateTemplateUrl(url);
      if (urlError) {
        return sendError(res, urlError, 400);
      }
      saved.url = url;
    }

    if (req.body?.queryParams !== undefined) {
      saved.queryParams = sanitizeKeyValueEntries(req.body.queryParams);
    }

    if (req.body?.headers !== undefined) {
      saved.headers = sanitizeKeyValueEntries(req.body.headers);
    }

    if (req.body?.auth !== undefined) {
      saved.auth = sanitizeAuthConfig(req.body.auth);
    }

    if (req.body?.body !== undefined || req.body?.bodyText !== undefined) {
      saved.bodyText =
        saved.method === 'GET'
          ? ''
          : sanitizeRequestBodyText(req.body?.body ?? req.body?.bodyText);
    }

    await saved.save();
    await saved.populate('project', 'name');
    return sendSuccess(res, { savedRequest: saved.toJSON() }, 200);
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/saved-requests/:id
 * Deletes a saved request owned by the signed-in user.
 */
export async function deleteSavedRequest(req, res, next) {
  try {
    const check = await findOwnedDocument(
      SavedRequest,
      req.params.id,
      req.user.id,
      'Saved request'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    await check.doc.deleteOne();
    return sendSuccess(
      res,
      { message: 'Saved request deleted.', deletedId: req.params.id },
      200
    );
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/saved-requests/:id/execute
 * Replays an owned saved request via the safe request executor and logs RequestHistory.
 */
export async function executeSavedRequest(req, res, next) {
  try {
    const check = await findOwnedDocument(
      SavedRequest,
      req.params.id,
      req.user.id,
      'Saved request'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    const saved = check.doc;
    // Allow runtime auth/header overrides when replaying templates whose secrets were redacted
    const runtimeAuth = req.body?.auth || { type: 'none' };
    const runtimeHeaders = Array.isArray(req.body?.headers)
      ? req.body.headers
      : saved.headers.filter((h) => !h.redacted);
    const timeoutMs = req.body?.timeoutMs;

    try {
      const result = await executeExternalRequest({
        method: saved.method,
        url: saved.url,
        queryParams: saved.queryParams.filter((p) => !p.redacted),
        headers: runtimeHeaders,
        auth: runtimeAuth,
        body: saved.method === 'GET' ? undefined : saved.bodyText,
        timeoutMs,
      });

      const historyItem = await recordRequestHistory({
        ownerId: req.user.id,
        projectId: saved.project,
        savedRequestId: saved._id,
        savedRequestName: saved.name,
        method: saved.method,
        url: saved.url,
        auth: runtimeAuth,
        headers: runtimeHeaders,
        result,
      });

      return sendSuccess(res, { result, historyItem }, 200);
    } catch (execErr) {
      let historyItem = null;
      if (execErr.statusCode >= 500 || execErr.errorType === 'timeout' || execErr.errorType === 'network') {
        historyItem = await recordRequestHistory({
          ownerId: req.user.id,
          projectId: saved.project,
          savedRequestId: saved._id,
          savedRequestName: saved.name,
          method: saved.method,
          url: saved.url,
          auth: runtimeAuth,
          headers: runtimeHeaders,
          error: execErr,
        });
      }

      if (execErr.statusCode) {
        return res.status(execErr.statusCode).json({
          ok: false,
          error: execErr.message,
          errorType: execErr.errorType || 'request_error',
          durationMs: execErr.durationMs ?? null,
          historyItem,
        });
      }
      throw execErr;
    }
  } catch (err) {
    return next(err);
  }
}
