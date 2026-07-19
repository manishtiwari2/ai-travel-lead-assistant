import { ApiError } from '../utils/ApiError.js';

/**
 * Runs when no route matched. Creates a 404 ApiError and forwards it to the
 * centralized error handler so every error leaves the app in the same shape.
 */
export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}
