/**
 * A small Error subclass that carries an HTTP status code.
 *
 * Throwing `new ApiError(404, 'Not found')` anywhere in the app lets the
 * centralized error handler respond with the right status instead of always
 * defaulting to 500. That is the only reason this class exists.
 */
export class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}
