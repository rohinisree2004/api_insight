/**
 * Sends a consistent JSON success payload across API Insight routes.
 */
export function sendSuccess(res, data = {}, statusCode = 200) {
  return res.status(statusCode).json({
    ok: true,
    ...data,
  });
}

/**
 * Sends a consistent JSON error payload across API Insight routes.
 */
export function sendError(res, message, statusCode = 500, details = undefined) {
  const payload = {
    ok: false,
    error: message,
  };

  if (details !== undefined) {
    payload.details = details;
  }

  return res.status(statusCode).json(payload);
}
