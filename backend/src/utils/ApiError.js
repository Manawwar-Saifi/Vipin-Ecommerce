/**
 * Custom error class for the entire application.
 *
 * Instead of doing `res.status(404).json({ message: '...' })` everywhere,
 * any module can simply:
 *
 *   throw ApiError.notFound('Product not found');
 *
 * The global errorHandler middleware catches it and sends a consistent
 * JSON response to the client.
 *
 * @example
 *   throw ApiError.badRequest('Invalid email', [
 *     { field: 'email', message: 'Must be a valid email address' }
 *   ]);
 *
 *   throw ApiError.unauthorized('Please login first');
 *   throw ApiError.forbidden('Admin access required');
 *   throw ApiError.notFound('Order not found');
 *   throw ApiError.conflict('Email already registered');
 *   throw ApiError.internal('Something went wrong');
 */

class ApiError extends Error {
  constructor(statusCode, message = 'Something went wrong', errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.success = false;
    this.errors = errors; // Field-level validation errors
    this.data = null;

    // Capture where the error was thrown (useful for debugging)
    Error.captureStackTrace(this, this.constructor);
  }

  // ── Factory methods ─────────────────────────────────────────────
  // Use these instead of `new ApiError(...)` for cleaner code.

  /** 400 — Bad input from the client */
  static badRequest(message = 'Bad request', errors = []) {
    return new ApiError(400, message, errors);
  }

  /** 401 — Not logged in or token expired */
  static unauthorized(message = 'Unauthorized') {
    return new ApiError(401, message);
  }

  /** 403 — Logged in but not allowed */
  static forbidden(message = 'Forbidden') {
    return new ApiError(403, message);
  }

  /** 404 — Resource doesn't exist */
  static notFound(message = 'Not found') {
    return new ApiError(404, message);
  }

  /** 409 — Duplicate / conflict (e.g. email already exists) */
  static conflict(message = 'Conflict') {
    return new ApiError(409, message);
  }

  /** 429 — Too many requests */
  static tooMany(message = 'Too many requests, please try again later') {
    return new ApiError(429, message);
  }

  /** 500 — Server-side error */
  static internal(message = 'Internal server error') {
    return new ApiError(500, message);
  }
}

export default ApiError;
