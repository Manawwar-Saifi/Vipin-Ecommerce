import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import pinoHttp from 'pino-http';

import logger from './src/config/logger.js';
import env from './src/config/env.js';
import errorHandler from './src/middleware/errorHandler.js';
import csrf from './src/middleware/csrf.js';
import ApiError from './src/utils/ApiError.js';
import routes from './src/routes.js';

// ── Create Express app ──────────────────────────────────────────────
const app = express();

// Behind a proxy, use X-Forwarded-For for req.ip (rate limiting, logs)
if (env.trustProxy > 0) app.set('trust proxy', env.trustProxy);

// ── Security headers (Helmet) ───────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: env.isProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", 'https://checkout.razorpay.com'],
            connectSrc: ["'self'", env.appUrl, 'https://api.razorpay.com', 'https://api.stripe.com'],
            imgSrc: ["'self'", 'data:', 'https:', 'http:'],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com'],
            frameSrc: ['https://checkout.razorpay.com'],
          },
        }
      : false,
    crossOriginEmbedderPolicy: env.isProd ? { policy: 'require-corp' } : false,
  })
);

// ── Structured request logging (Pino) ───────────────────────────────
app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.path === '/api/v1/health',
    },
    customSuccessMessage: (req, res) => `${req.method} ${req.originalUrl} ${res.statusCode}`,
    customErrorMessage: (req, res, err) => `${req.method} ${req.originalUrl} ${res.statusCode} ${err.message}`,
  })
);

// ── Payment webhook routes (need raw body) ──────────────────────────
// MUST be registered BEFORE express.json() — Stripe + Razorpay both verify
// signatures over the exact raw bytes of the request body.
import {
  handleRazorpayWebhook,
  handleStripeWebhook,
} from './src/modules/payment/payment.controller.js';
app.post(
  '/api/v1/payments/webhook/razorpay',
  express.raw({ type: '*/*' }),
  handleRazorpayWebhook
);
app.post(
  '/api/v1/payments/webhook/stripe',
  express.raw({ type: 'application/json' }),
  handleStripeWebhook
);

// ── Global Middleware ───────────────────────────────────────────────

// CORS — only allow listed origins (from .env)
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (Postman, curl, server-to-server)
      if (!origin) return callback(null, true);

      if (env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }

      callback(ApiError.forbidden(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true, // allow cookies (refresh token)
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  })
);

// Parse JSON bodies (limit 10mb for image base64 if needed)
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true }));

// Parse cookies (for refresh token) — signed with secret from .env
app.use(cookieParser(env.cookieSecret));

// ── CSRF protection (global for state-changing /api/v1 requests) ────
app.use('/api/v1', csrf);

// ── Auth-specific rate limiting (stricter) ──────────────────────────
const authLimiter = rateLimit({
  windowMs: env.authRateLimit.windowMs,
  max: env.authRateLimit.max,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many authentication requests, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipFailedRequests: false,
});
// Only credential-guessing / email-sending endpoints get the strict limit.
// /auth/me and /auth/refresh-token are called on every page load and must
// not count against it.
for (const path of [
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/v1/auth/resend-verification',
  '/api/v1/auth/change-password',
]) {
  app.use(path, authLimiter);
}

// ── General rate limiting ───────────────────────────────────────────
const limiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many requests, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', limiter);

// ── API Routes ──────────────────────────────────────────────────────
app.use('/api/v1', routes);

// ── 404 Handler — unknown routes ────────────────────────────────────
app.use((req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
});

// ── Global Error Handler (MUST be last) ─────────────────────────────
app.use(errorHandler);

export default app;
