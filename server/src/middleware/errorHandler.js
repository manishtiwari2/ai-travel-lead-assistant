import { env } from '../config/env.js';

/**
 * Centralized error handler. Express recognizes it as error-handling
 * middleware because it takes four arguments. Every error in the app funnels
 * here so responses share one consistent JSON shape.
 */
// eslint-disable-next-line no-unused-vars -- `next` is required for Express to treat this as an error handler.
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;

  // Log the full error server-side for debugging.
  console.error(`Error on ${req.method} ${req.originalUrl}:`, err.message);

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    // Only expose the stack trace outside of production.
    ...(env.nodeEnv !== 'production' && { stack: err.stack }),
  });
}
