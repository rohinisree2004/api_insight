import Endpoint from '../models/Endpoint.js';
import MonitorLog from '../models/MonitorLog.js';
import { executeExternalRequest } from './requestExecutor.js';
import { validateResponseAgainstSchema } from '../utils/schemaValidator.js';

const inFlightEndpoints = new Set();

export function getInFlightCount() {
  return inFlightEndpoints.size;
}

export function computeNextCheckAt(intervalMinutes, fromDate = new Date()) {
  const safeMinutes = Math.max(1, Number(intervalMinutes) || 5);
  return new Date(fromDate.getTime() + safeMinutes * 60_000);
}

function mapErrorToFailureReason(err) {
  if (err?.errorType === 'timeout') return 'timeout';
  if (err?.errorType === 'network') return 'network';
  if (err?.errorType === 'size_limit') return 'size_limit';
  if (err?.statusCode === 403) return 'ssrf_blocked';
  return 'unknown';
}

/**
 * Executes a single health check for a registered Endpoint, persists a MonitorLog,
 * and updates the Endpoint's last-check / next-check snapshot.
 */
export async function runEndpointCheck(
  endpointDoc,
  { trigger = 'scheduled', executor = executeExternalRequest } = {}
) {
  const endpointId = endpointDoc._id.toString();

  if (trigger === 'scheduled' && !endpointDoc.enabled) {
    return { skipped: true, reason: 'disabled' };
  }

  if (inFlightEndpoints.has(endpointId)) {
    return { skipped: true, reason: 'already_in_flight' };
  }

  inFlightEndpoints.add(endpointId);

  const now = new Date();
  let status = null;
  let statusText = '';
  let durationMs = 0;
  let sizeBytes = 0;
  let success = false;
  let slowResponse = false;
  let failureReason = 'none';
  let errorMessage = '';
  let schemaValidation = {
    checked: false,
    valid: null,
    summary: '',
    errors: [],
  };

  try {
    const result = await executor({
      method: endpointDoc.method,
      url: endpointDoc.url,
      headers: (endpointDoc.headers || []).filter((h) => !h.redacted),
      body: endpointDoc.method === 'GET' ? undefined : endpointDoc.bodyText,
      timeoutMs: endpointDoc.timeoutMs,
    });

    status = result.status;
    statusText = result.statusText || '';
    durationMs = result.durationMs ?? 0;
    sizeBytes = result.sizeBytes ?? 0;
    slowResponse = durationMs >= (endpointDoc.slowThresholdMs || 1500);

    const statusMatches = status === endpointDoc.expectedStatus;
    success = statusMatches;
    if (!statusMatches) {
      failureReason = 'unexpected_status';
      errorMessage = `Expected HTTP ${endpointDoc.expectedStatus}, received ${status}`;
    }

    if (endpointDoc.responseSchema) {
      schemaValidation = validateResponseAgainstSchema(
        endpointDoc.responseSchema,
        result
      );
      if (schemaValidation.checked && !schemaValidation.valid) {
        success = false;
        if (statusMatches) {
          failureReason = 'schema_mismatch';
          errorMessage = schemaValidation.summary;
        } else {
          errorMessage = `${errorMessage}; Schema: ${schemaValidation.summary}`.slice(
            0,
            500
          );
        }
      }
    }
  } catch (err) {
    success = false;
    durationMs = err.durationMs ?? 0;
    failureReason = mapErrorToFailureReason(err);
    errorMessage = String(err.message || 'Endpoint check failed').slice(0, 500);
    slowResponse = durationMs >= (endpointDoc.slowThresholdMs || 1500);
  } finally {
    inFlightEndpoints.delete(endpointId);
  }

  const logDoc = await MonitorLog.create({
    endpoint: endpointDoc._id,
    project: endpointDoc.project?._id || endpointDoc.project,
    owner: endpointDoc.owner,
    trigger,
    timestamp: now,
    method: endpointDoc.method,
    url: endpointDoc.url,
    expectedStatus: endpointDoc.expectedStatus,
    status,
    statusText,
    durationMs,
    sizeBytes,
    success,
    slowResponse,
    failureReason,
    errorMessage,
    schemaValidation,
  });

  endpointDoc.lastCheckedAt = now;
  endpointDoc.lastStatus = status;
  endpointDoc.lastDurationMs = durationMs;
  endpointDoc.lastError = errorMessage;
  endpointDoc.lastSchemaValid = schemaValidation.checked
    ? schemaValidation.valid
    : null;
  endpointDoc.lastSchemaError =
    schemaValidation.checked && !schemaValidation.valid
      ? schemaValidation.summary
      : '';
  endpointDoc.lastOutcome = !endpointDoc.enabled
    ? 'paused'
    : !success
      ? 'failing'
      : slowResponse
        ? 'slow'
        : 'healthy';
  endpointDoc.nextCheckAt = endpointDoc.enabled
    ? computeNextCheckAt(endpointDoc.intervalMinutes, now)
    : null;

  await endpointDoc.save();

  await Promise.all([
    logDoc.populate('endpoint', 'name'),
    logDoc.populate('project', 'name'),
    endpointDoc.populate('project', 'name'),
  ]);

  return {
    skipped: false,
    log: logDoc.toJSON(),
    endpoint: endpointDoc.toJSON(),
  };
}
