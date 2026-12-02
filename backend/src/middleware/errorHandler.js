import env from '../config/env.js';
import { captureException } from '../utils/monitor.js';

/**
 * Global error handler — the SINGLE place that formats error responses.
 *
 * Every error in the app (thrown manually, from Mongoose, JWT, Multer, etc.)
 * lands here. This middleware converts it into a consistent JSON shape:
 *
 *   {
 *     success: false,
 *     statusCode: 400,
 *     message: "Validation failed",
 *     errors: [...],       // optional field-level errors
 *     stack: "..."          // only in development
 *   }
 *
 * Mount this LAST in app.js:
 *   app.use(errorHandler);
 */

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = {
    statusCode: err.statusCode || 500,
    message: err.message || 'Internal server error',
    errors: err.errors || [],
  };

  // ── Mongoose: Validation error (required fields, min/max, etc.) ──
  if (err.name === 'ValidationError') {
    const fieldErrors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    error.statusCode = 400;
    error.message = 'Validation failed';
    error.errors = fieldErrors;
  }

  // ── Mongoose: Bad ObjectId ────────────────────────────────────────
  if (err.name === 'CastError') {
    error.statusCode = 400;
    error.message = `Invalid ${err.path}: ${err.value}`;
  }

  // ── Mongoose: Duplicate key (unique fields like email) ────────────
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || err.keyPattern || {})[0] || 'value';
    error.statusCode = 409;
    error.message = `${field} already exists`;
  }

  // ── JWT: Token expired ────────────────────────────────────────────
  if (err.name === 'TokenExpiredError') {
    error.statusCode = 401;
    error.message = 'Token has expired, please login again';
  }

  // ── JWT: Invalid token ────────────────────────────────────────────
  if (err.name === 'JsonWebTokenError') {
    error.statusCode = 401;
    error.message = 'Invalid token, please login again';
  }

  // ── Multer: File too large ────────────────────────────────────────
  if (err.code === 'LIMIT_FILE_SIZE') {
    error.statusCode = 400;
    error.message = 'File too large. Maximum size is 5MB';
  }

  // ── Multer: Too many files ────────────────────────────────────────
  if (err.code === 'LIMIT_FILE_COUNT') {
    error.statusCode = 400;
    error.message = 'Too many files. Maximum is 10';
  }

  // ── Multer: Wrong file type ───────────────────────────────────────
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    error.statusCode = 400;
    error.message = 'Unexpected file field';
  }

  // ── Log the full error in development ─────────────────────────────
  if (env.isDev) {
    console.error('─── ERROR ───');
    console.error(err);
  }

  // ── Report unexpected (5xx) errors to monitoring (Sentry if SENTRY_DSN set)
  if (error.statusCode >= 500) {
    captureException(err, { method: req.method, path: req.originalUrl });
  }

  // Never leak internal error details to clients in production
  if (error.statusCode >= 500 && env.isProd) {
    error.message = 'Internal server error';
  }

  // ── Send response ─────────────────────────────────────────────────
  res.status(error.statusCode).json({
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    errors: error.errors.length > 0 ? error.errors : undefined,
    stack: env.isDev ? err.stack : undefined,
  });
};

export default errorHandler;
