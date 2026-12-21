import mongoose from 'mongoose';
import Project from '../models/Project.js';
import SavedRequest from '../models/SavedRequest.js';
import { executeExternalRequest } from '../services/requestExecutor.js';
import { recordRequestHistory } from '../services/historyService.js';
import { findOwnedDocument } from '../utils/ownership.js';
import { sendError, sendSuccess } from '../utils/response.js';
import {
  parseAndValidateSchema,
  validateResponseAgainstSchema,
} from '../utils/schemaValidator.js';

/**
 * POST /api/tester/execute
 * Executes an outbound API request safely on behalf of the frontend tester.
 * If the user is signed in and MongoDB is connected, records sanitized history.
 */
export async function executeTesterRequest(req, res, next) {
  try {
    const {
      method,
      url,
      queryParams,
      headers,
      auth,
      body,
      timeoutMs,
      projectId,
      savedRequestId,
      responseSchema,
    } = req.body || {};

    const schemaCheck = parseAndValidateSchema(responseSchema);
    if (schemaCheck.error) {
      return res.status(400).json({
        ok: false,
        error: schemaCheck.error,
        errorType: 'schema_error',
        durationMs: null,
      });
    }

    let validatedProjectId = null;
    let validatedSavedId = null;
    let validatedSavedName = '';

    const canPersistHistory =
      Boolean(req.user) && mongoose.connection.readyState === 1;

    if (canPersistHistory && projectId) {
      const projCheck = await findOwnedDocument(
        Project,
        projectId,
        req.user.id,
        'Project'
      );
      if (projCheck.error) {
        return sendError(res, projCheck.error, projCheck.statusCode);
      }
      validatedProjectId = projCheck.doc._id;
    }

    if (canPersistHistory && savedRequestId) {
      const savedCheck = await findOwnedDocument(
        SavedRequest,
        savedRequestId,
        req.user.id,
        'Saved request'
      );
      if (savedCheck.error) {
        return sendError(res, savedCheck.error, savedCheck.statusCode);
      }
      validatedSavedId = savedCheck.doc._id;
      validatedSavedName = savedCheck.doc.name;
      if (!validatedProjectId) {
        validatedProjectId = savedCheck.doc.project;
      }
    }

    try {
      const result = await executeExternalRequest({
        method,
        url,
        queryParams,
        headers,
        auth,
        body,
        timeoutMs,
      });

      const schemaValidation = schemaCheck.schema
        ? validateResponseAgainstSchema(schemaCheck.schema, result)
        : { checked: false, valid: null, summary: '', errors: [] };

      result.schemaValidation = schemaValidation;

      let historyItem = null;
      if (canPersistHistory) {
        historyItem = await recordRequestHistory({
          ownerId: req.user.id,
          projectId: validatedProjectId,
          savedRequestId: validatedSavedId,
          savedRequestName: validatedSavedName,
          method,
          url,
          auth,
          headers,
          result,
          schemaValidation,
        });
      }

      return sendSuccess(res, { result, historyItem }, 200);
    } catch (execErr) {
      let historyItem = null;
      if (
        canPersistHistory &&
        (execErr.errorType === 'timeout' ||
          execErr.errorType === 'network' ||
          execErr.errorType === 'size_limit')
      ) {
        historyItem = await recordRequestHistory({
          ownerId: req.user.id,
          projectId: validatedProjectId,
          savedRequestId: validatedSavedId,
          savedRequestName: validatedSavedName,
          method,
          url,
          auth,
          headers,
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
