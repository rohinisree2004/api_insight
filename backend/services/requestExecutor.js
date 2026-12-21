import axios from 'axios';
import { validateExternalUrl } from '../utils/urlValidator.js';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'DELETE']);
const BLOCKED_REQUEST_HEADERS = new Set([
  'host',
  'content-length',
  'connection',
  'transfer-encoding',
]);
const DEFAULT_TIMEOUT_MS = 10000;
const MIN_TIMEOUT_MS = 1000;
const MAX_TIMEOUT_MS = 30000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_DISPLAY_CHARS = 200000;

function normalizeKeyValueEntries(entries) {
  if (!entries) return [];

  if (Array.isArray(entries)) {
    return entries
      .filter((item) => item && item.enabled !== false)
      .map((item) => ({
        key: typeof item.key === 'string' ? item.key.trim() : '',
        value: item.value !== undefined && item.value !== null ? String(item.value) : '',
      }))
      .filter((item) => item.key.length > 0);
  }

  if (typeof entries === 'object') {
    return Object.entries(entries)
      .map(([key, value]) => ({
        key: key.trim(),
        value: value !== undefined && value !== null ? String(value) : '',
      }))
      .filter((item) => item.key.length > 0);
  }

  return [];
}

function applyAuthHeader(headers, auth) {
  if (!auth || !auth.type || auth.type === 'none') return;

  if (auth.type === 'bearer') {
    const token = typeof auth.token === 'string' ? auth.token.trim() : '';
    if (!token) {
      const err = new Error('Bearer token is required when Bearer auth is selected.');
      err.statusCode = 400;
      throw err;
    }
    headers.Authorization = `Bearer ${token}`;
    return;
  }

  if (auth.type === 'basic') {
    const username = typeof auth.username === 'string' ? auth.username : '';
    const password = typeof auth.password === 'string' ? auth.password : '';
    if (!username) {
      const err = new Error('Username is required when Basic auth is selected.');
      err.statusCode = 400;
      throw err;
    }
    const encoded = Buffer.from(`${username}:${password}`, 'utf8').toString('base64');
    headers.Authorization = `Basic ${encoded}`;
    return;
  }

  if (auth.type === 'apikey') {
    const headerName =
      typeof auth.headerName === 'string' && auth.headerName.trim()
        ? auth.headerName.trim()
        : 'X-API-Key';
    const apiKey = typeof auth.apiKey === 'string' ? auth.apiKey.trim() : '';
    if (!apiKey) {
      const err = new Error('API key value is required when API Key auth is selected.');
      err.statusCode = 400;
      throw err;
    }
    headers[headerName] = apiKey;
    return;
  }

  const err = new Error(`Unsupported auth type "${auth.type}".`);
  err.statusCode = 400;
  throw err;
}

function parseRequestBody(method, rawBody) {
  if (method === 'GET' || rawBody === undefined || rawBody === null) {
    return undefined;
  }

  if (typeof rawBody === 'string') {
    const trimmed = rawBody.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed);
    } catch {
      const err = new Error('Request body must be valid JSON.');
      err.statusCode = 400;
      throw err;
    }
  }

  if (typeof rawBody === 'object') {
    return rawBody;
  }

  const err = new Error('Request body must be valid JSON.');
  err.statusCode = 400;
  throw err;
}

function parseResponseBody(rawText, headers) {
  const text = typeof rawText === 'string' ? rawText : String(rawText ?? '');
  const sizeBytes = Buffer.byteLength(text, 'utf8');
  const contentType = String(headers?.['content-type'] || '').toLowerCase();

  if (!text.trim()) {
    return { isJson: false, body: '', sizeBytes, truncated: false };
  }

  const looksJson =
    contentType.includes('json') ||
    text.trim().startsWith('{') ||
    text.trim().startsWith('[');

  if (looksJson) {
    try {
      const parsed = JSON.parse(text);
      return { isJson: true, body: parsed, sizeBytes, truncated: false };
    } catch {
      // Fall back cleanly to plain text if Content-Type claimed JSON but body is invalid JSON
    }
  }

  const truncated = text.length > MAX_DISPLAY_CHARS;
  return {
    isJson: false,
    body: truncated ? `${text.slice(0, MAX_DISPLAY_CHARS)}\n\n...[truncated]` : text,
    sizeBytes,
    truncated,
  };
}

/**
 * Safely executes an outbound HTTP request via Axios with SSRF validation,
 * timeout clamping, and structured handling of JSON, non-JSON, and network errors.
 */
export async function executeExternalRequest({
  method = 'GET',
  url,
  queryParams = [],
  headers: rawHeaders = [],
  auth = { type: 'none' },
  body,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  const upperMethod = String(method || '').toUpperCase();
  if (!ALLOWED_METHODS.has(upperMethod)) {
    const err = new Error('Method must be one of GET, POST, PUT, or DELETE.');
    err.statusCode = 400;
    throw err;
  }

  const targetUrl = await validateExternalUrl(url);

  for (const param of normalizeKeyValueEntries(queryParams)) {
    targetUrl.searchParams.append(param.key, param.value);
  }

  const headers = {};
  for (const entry of normalizeKeyValueEntries(rawHeaders)) {
    if (!BLOCKED_REQUEST_HEADERS.has(entry.key.toLowerCase())) {
      headers[entry.key] = entry.value;
    }
  }

  applyAuthHeader(headers, auth);

  const parsedBody = parseRequestBody(upperMethod, body);
  if (parsedBody !== undefined) {
    const hasContentType = Object.keys(headers).some(
      (k) => k.toLowerCase() === 'content-type'
    );
    if (!hasContentType) {
      headers['Content-Type'] = 'application/json';
    }
  }

  const numericTimeout = Number(timeoutMs);
  const effectiveTimeout = Number.isFinite(numericTimeout)
    ? Math.min(Math.max(numericTimeout, MIN_TIMEOUT_MS), MAX_TIMEOUT_MS)
    : DEFAULT_TIMEOUT_MS;

  const startedAt = process.hrtime.bigint();

  try {
    const response = await axios.request({
      method: upperMethod,
      url: targetUrl.toString(),
      headers,
      data: parsedBody,
      timeout: effectiveTimeout,
      maxRedirects: 0,
      maxContentLength: MAX_RESPONSE_BYTES,
      maxBodyLength: 1024 * 1024,
      responseType: 'text',
      transformResponse: [(data) => data],
      validateStatus: () => true,
    });

    const durationMs = Math.round(
      Number(process.hrtime.bigint() - startedAt) / 1e6
    );
    const parsedResponse = parseResponseBody(response.data, response.headers);

    return {
      executed: true,
      finalUrl: targetUrl.toString(),
      method: upperMethod,
      status: response.status,
      statusText: response.statusText || '',
      isSuccessStatus: response.status >= 200 && response.status < 300,
      durationMs,
      sizeBytes: parsedResponse.sizeBytes,
      headers: response.headers || {},
      isJson: parsedResponse.isJson,
      body: parsedResponse.body,
      truncated: parsedResponse.truncated,
    };
  } catch (err) {
    const durationMs = Math.round(
      Number(process.hrtime.bigint() - startedAt) / 1e6
    );

    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      const timeoutErr = new Error(
        `Request timed out after ${effectiveTimeout} ms.`
      );
      timeoutErr.statusCode = 504;
      timeoutErr.errorType = 'timeout';
      timeoutErr.durationMs = durationMs;
      throw timeoutErr;
    }

    if (err.code === 'ERR_FR_MAX_CONTENT_LENGTH_EXCEEDED' || err.message?.includes('maxContentLength')) {
      const sizeErr = new Error(
        'Response exceeded the 2 MB safety limit.'
      );
      sizeErr.statusCode = 502;
      sizeErr.errorType = 'size_limit';
      sizeErr.durationMs = durationMs;
      throw sizeErr;
    }

    const networkErr = new Error(
      `Network error reaching target API: ${err.message}`
    );
    networkErr.statusCode = 502;
    networkErr.errorType = 'network';
    networkErr.durationMs = durationMs;
    throw networkErr;
  }
}
