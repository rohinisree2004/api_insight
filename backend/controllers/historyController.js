import Project from '../models/Project.js';
import RequestHistory from '../models/RequestHistory.js';
import { findOwnedDocument } from '../utils/ownership.js';
import { sendError, sendSuccess } from '../utils/response.js';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE']);

/**
 * GET /api/history
 * Lists request execution history for the signed-in user with optional filters.
 */
export async function listHistory(req, res, next) {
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

    if (req.query.method) {
      const method = String(req.query.method).toUpperCase();
      if (ALLOWED_METHODS.has(method)) {
        filter.method = method;
      }
    }

    if (req.query.status) {
      const statusParam = String(req.query.status).toLowerCase();
      if (statusParam === 'success') {
        filter.isSuccess = true;
      } else if (statusParam === 'error') {
        filter.isSuccess = false;
      } else if (/^\d{3}$/.test(statusParam)) {
        filter.status = Number(statusParam);
      }
    }

    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      const escaped = req.query.q
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { url: regex },
        { savedRequestName: regex },
        { responseExcerpt: regex },
        { errorMessage: regex },
      ];
    }

    const parsedLimit = Number(req.query.limit);
    const limit = Number.isFinite(parsedLimit)
      ? Math.min(Math.max(parsedLimit, 1), 100)
      : 50;

    const history = await RequestHistory.find(filter)
      .populate('project', 'name')
      .sort({ executedAt: -1 })
      .limit(limit);

    return sendSuccess(
      res,
      { history: history.map((item) => item.toJSON()) },
      200
    );
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/history/:id
 * Deletes a single owned history entry.
 */
export async function deleteHistoryItem(req, res, next) {
  try {
    const check = await findOwnedDocument(
      RequestHistory,
      req.params.id,
      req.user.id,
      'History entry'
    );
    if (check.error) {
      return sendError(res, check.error, check.statusCode);
    }

    await check.doc.deleteOne();
    return sendSuccess(
      res,
      { message: 'History entry deleted.', deletedId: req.params.id },
      200
    );
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/history
 * Clears all history entries owned by the signed-in user (optionally filtered by projectId).
 */
export async function clearHistory(req, res, next) {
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

    const deleted = await RequestHistory.deleteMany(filter);
    return sendSuccess(
      res,
      { message: 'Request history cleared.', deletedCount: deleted.deletedCount },
      200
    );
  } catch (err) {
    return next(err);
  }
}
