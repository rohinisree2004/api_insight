const SENSITIVE_KEY_PATTERN =
  /^(authorization|proxy-authorization|x-api-key|api-key|x-auth-token|x-access-token|cookie|set-cookie)$/i;

const SENSITIVE_PARTIAL_PATTERN =
  /(token|secret|password|passwd|api[-_]?key|private[-_]?key|credential|auth)/i;

const MAX_BODY_CHARS = 20000;
const MAX_EXCERPT_CHARS = 800;

export function isSensitiveKey(key) {
  if (typeof key !== 'string') return false;
  const trimmed = key.trim();
  return (
    SENSITIVE_KEY_PATTERN.test(trimmed) ||
    SENSITIVE_PARTIAL_PATTERN.test(trimmed)
  );
}

/**
 * Normalizes and redacts secret values from header or query param lists.
 */
export function sanitizeKeyValueEntries(entries = []) {
  if (!Array.isArray(entries)) return [];

  return entries
    .filter((item) => item && typeof item.key === 'string' && item.key.trim())
    .map((item) => {
      const key = item.key.trim();
      const rawVal =
        item.value !== undefined && item.value !== null ? String(item.value) : '';
      const sensitive = isSensitiveKey(key) && rawVal.length > 0;

      return {
        key,
        value: sensitive ? '[REDACTED]' : rawVal,
        enabled: item.enabled !== false,
        redacted: Boolean(sensitive || item.redacted),
      };
    });
}

/**
 * Strips raw tokens, passwords, and API keys from auth configuration before DB storage.
 */
export function sanitizeAuthConfig(auth = {}) {
  const allowedTypes = new Set(['none', 'bearer', 'basic', 'apikey']);
  const type = allowedTypes.has(auth?.type) ? auth.type : 'none';

  const headerName =
    type === 'apikey' && typeof auth?.headerName === 'string' && auth.headerName.trim()
      ? auth.headerName.trim()
      : type === 'apikey'
        ? 'X-API-Key'
        : '';

  const hasSecret = Boolean(
    auth?.hasSecret ||
      (type === 'bearer' && typeof auth?.token === 'string' && auth.token.trim()) ||
      (type === 'basic' &&
        ((typeof auth?.username === 'string' && auth.username.trim()) ||
          (typeof auth?.password === 'string' && auth.password.length > 0))) ||
      (type === 'apikey' && typeof auth?.apiKey === 'string' && auth.apiKey.trim())
  );

  return {
    type,
    headerName,
    hasSecret,
  };
}

/**
 * Recursively redacts secret-looking fields inside parsed JSON objects.
 */
export function redactJsonSecrets(value, depth = 0) {
  if (depth > 8 || value === null || value === undefined) return value;

  if (Array.isArray(value)) {
    return value.map((item) => redactJsonSecrets(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (isSensitiveKey(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactJsonSecrets(v, depth + 1);
      }
    }
    return out;
  }

  return value;
}

/**
 * Sanitizes a request body string before saving a request template.
 */
export function sanitizeRequestBodyText(body) {
  if (body === undefined || body === null) return '';
  const text =
    typeof body === 'string' ? body : JSON.stringify(body, null, 2);

  if (!text.trim()) return '';

  try {
    const parsed = JSON.parse(text);
    const redacted = redactJsonSecrets(parsed);
    return JSON.stringify(redacted, null, 2).slice(0, MAX_BODY_CHARS);
  } catch {
    return text.slice(0, MAX_BODY_CHARS);
  }
}

/**
 * Redacts sensitive query parameter values from a URL string before storing in history.
 */
export function redactUrlSecrets(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    for (const key of [...parsed.searchParams.keys()]) {
      if (isSensitiveKey(key)) {
        parsed.searchParams.set(key, 'REDACTED');
      }
    }
    return parsed.toString();
  } catch {
    return String(rawUrl || '');
  }
}

/**
 * Determines whether any auth secret or sensitive header was sent with the request.
 */
export function requestUsedSecrets({ auth, headers }) {
  if (auth && auth.type && auth.type !== 'none') {
    return true;
  }
  if (Array.isArray(headers)) {
    return headers.some(
      (h) => h && h.enabled !== false && isSensitiveKey(h.key) && String(h.value || '').trim()
    );
  }
  return false;
}

/**
 * Creates a safe, size-limited response excerpt for RequestHistory.
 */
export function createSafeResponseSummary(result, hadSecrets) {
  if (!result) {
    return { responseExcerpt: '', bodyOmittedForPrivacy: false };
  }

  if (hadSecrets) {
    return {
      responseExcerpt:
        '[Response body omitted by default because request included authentication credentials]',
      bodyOmittedForPrivacy: true,
    };
  }

  let text = '';
  if (result.isJson) {
    const sanitized = redactJsonSecrets(result.body);
    text = JSON.stringify(sanitized);
  } else {
    text = String(result.body || '');
  }

  const trimmed = text.trim();
  const responseExcerpt =
    trimmed.length > MAX_EXCERPT_CHARS
      ? `${trimmed.slice(0, MAX_EXCERPT_CHARS)}...`
      : trimmed;

  return { responseExcerpt, bodyOmittedForPrivacy: false };
}
