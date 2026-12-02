import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

/**
 * CSRF protection middleware for cookie-based authentication.
 *
 * Since the refresh token is stored in a signed httpOnly cookie (vulnerable
 * to CSRF), state-changing requests require an X-CSRF-Token header that
 * matches the `csrf` claim embedded in the access token JWT.
 *
 * This middleware is self-contained: it verifies the access token itself
 * and extracts the `csrf` claim, so it can be applied globally without
 * depending on the `auth` middleware having run first.
 *
 * Exempt methods: GET, HEAD, OPTIONS (safe methods)
 * Exempt routes: payment webhooks (signature-verified), public auth endpoints,
 * health check.
 *
 * Usage (global):
 *   app.use('/api/v1', csrf);
 *
 * Frontend:
 *   const { csrf } = jwt_decode(accessToken);
 *   axios.post('/orders', data, { headers: { 'X-CSRF-Token': csrf } });
 */

const STATE_CHANGING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Routes exempt from CSRF (use signature verification or are public read-only)
const EXEMPT_PATHS = [
  '/api/v1/payments/webhook/razorpay',
  '/api/v1/payments/webhook/stripe',
  '/api/v1/auth/register',
  '/api/v1/auth/login',
  '/api/v1/auth/refresh-token',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/v1/auth/verify-email',
  '/api/v1/auth/resend-verification',
  '/api/v1/health',
];

export function csrf(req, res, next) {
  // Safe methods don't mutate state — skip
  if (!STATE_CHANGING.has(req.method)) {
    return next();
  }

  // Exempt webhooks and public auth endpoints
  if (EXEMPT_PATHS.some((p) => req.originalUrl.startsWith(p))) {
    return next();
  }

  // Must have an access token
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Access token required');
  }

  const accessToken = authHeader.split(' ')[1];
  let decoded;
  try {
    decoded = jwt.verify(accessToken, env.jwt.accessSecret);
  } catch {
    throw ApiError.unauthorized('Invalid or expired access token');
  }

  // Attach minimal user info for downstream middleware (auth, authorize)
  req.user = {
    _id: decoded.id,
    email: decoded.email,
    role: decoded.role,
  };

  // Verify CSRF token matches the claim in the access token
  const csrfHeader = req.headers['x-csrf-token'];
  const a = Buffer.from(String(csrfHeader || ''));
  const b = Buffer.from(String(decoded.csrf || ''));
  // Constant-time compare (length check first — timingSafeEqual needs equal lengths)
  if (!csrfHeader || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw ApiError.forbidden('CSRF token mismatch');
  }

  next();
}

export default csrf;
