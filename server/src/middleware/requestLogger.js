/**
 * Logs one line per request: method, path, status code, and duration.
 * Kept intentionally tiny; swap for a library like `morgan` if richer logging
 * is ever needed.
 */
export function requestLogger(req, res, next) {
  const startedAt = Date.now();

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${durationMs}ms`);
  });

  next();
}
