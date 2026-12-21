import RequestHistory from '../models/RequestHistory.js';
import {
  createSafeResponseSummary,
  redactUrlSecrets,
  requestUsedSecrets,
} from '../utils/sanitizer.js';

/**
 * Persists a sanitized execution log entry in RequestHistory.
 */
export async function recordRequestHistory({
  ownerId,
  projectId = null,
  savedRequestId = null,
  savedRequestName = '',
  method,
  url,
  auth,
  headers,
  result = null,
  error = null,
  schemaValidation = null,
}) {
  const hadSecrets = requestUsedSecrets({ auth, headers });
  const safeUrl = redactUrlSecrets(result?.finalUrl || url);
  const { responseExcerpt, bodyOmittedForPrivacy } = createSafeResponseSummary(
    result,
    hadSecrets
  );

  const historyDoc = await RequestHistory.create({
    owner: ownerId,
    project: projectId || null,
    savedRequest: savedRequestId || null,
    savedRequestName: savedRequestName || '',
    method: String(method || 'GET').toUpperCase(),
    url: safeUrl,
    status: result ? result.status : null,
    statusText: result ? result.statusText || '' : '',
    isSuccess: Boolean(result?.isSuccessStatus),
    errorType: error ? error.errorType || 'request_error' : null,
    errorMessage: error ? String(error.message || '').slice(0, 500) : '',
    durationMs: result ? result.durationMs : error?.durationMs ?? 0,
    sizeBytes: result ? result.sizeBytes || 0 : 0,
    isJson: Boolean(result?.isJson),
    responseExcerpt,
    bodyOmittedForPrivacy,
    schemaValidation: schemaValidation || {
      checked: false,
      valid: null,
      summary: '',
      errors: [],
    },
    executedAt: new Date(),
  });

  await historyDoc.populate('project', 'name');
  return historyDoc.toJSON();
}
