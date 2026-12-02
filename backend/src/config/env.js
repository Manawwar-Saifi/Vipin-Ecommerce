import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from backend root
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

/**
 * Centralized environment configuration.
 *
 * Every env variable the app needs is read HERE and nowhere else.
 * If a required variable is missing, the app crashes at startup — not
 * five minutes later when some request happens to need it.
 */

// ── Helper ──────────────────────────────────────────────────────────
function required(key) {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optional(key, fallback) {
  return process.env[key] || fallback;
}

// ── Config object ───────────────────────────────────────────────────
const env = {
  // App
  nodeEnv: optional('NODE_ENV', 'development'),
  port: parseInt(optional('PORT', '5000'), 10),
  isDev: optional('NODE_ENV', 'development') === 'development',
  isProd: optional('NODE_ENV', 'development') === 'production',

  // Database
  mongoUri: required('MONGO_URI'),

  // JWT
  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET'),
    refreshSecret: required('JWT_REFRESH_SECRET'),
    accessExpiry: optional('JWT_ACCESS_EXPIRY', '15m'),
    refreshExpiry: optional('JWT_REFRESH_EXPIRY', '7d'),
  },

  // Cloudinary
  cloudinary: {
    cloudName: optional('CLOUDINARY_CLOUD_NAME', ''),
    apiKey: optional('CLOUDINARY_API_KEY', ''),
    apiSecret: optional('CLOUDINARY_API_SECRET', ''),
  },

  // Stripe
  stripe: {
    secretKey: optional('STRIPE_SECRET_KEY', ''),
    webhookSecret: optional('STRIPE_WEBHOOK_SECRET', ''),
  },

  // Razorpay
  razorpay: {
    keyId: optional('RAZORPAY_KEY_ID', ''),
    keySecret: optional('RAZORPAY_KEY_SECRET', ''),
    webhookSecret: optional('RAZORPAY_WEBHOOK_SECRET', ''),
  },

  // Integrations — admin-managed secrets encryption
  integrations: {
    encryptionKey: required('INTEGRATIONS_ENCRYPTION_KEY'),
    previousEncryptionKey: optional('PREVIOUS_ENCRYPTION_KEY', ''),
  },

  // Public app URL (used in email links)
  appUrl: optional('APP_URL', 'http://localhost:5173'),

  // Cron jobs — set to 'true' to disable all scheduled jobs (dev/test)
  disableCron: optional('DISABLE_CRON', 'false') === 'true',

  // Redis
  redisUrl: optional('REDIS_URL', 'redis://localhost:6379'),

  // Email
  smtp: {
    host: optional('SMTP_HOST', 'smtp.gmail.com'),
    port: parseInt(optional('SMTP_PORT', '587'), 10),
    user: optional('SMTP_USER', ''),
    pass: optional('SMTP_PASS', ''),
  },

  // CORS — comma-separated origins parsed into array
  corsOrigins: optional('CORS_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  // Cookie
  cookieSecret: required('COOKIE_SECRET'),

  // Rate Limiting
  rateLimit: {
    windowMs: parseInt(optional('RATE_LIMIT_WINDOW_MS', '900000'), 10), // 15 min
    max: parseInt(optional('RATE_LIMIT_MAX', '1000'), 10),
  },

  // Number of reverse proxies in front of the app (Vercel/Nginx/Cloudflare).
  // Needed so rate limits key on the real client IP, not the proxy's.
  // Default: 1 in production, 0 (off) elsewhere.
  trustProxy: parseInt(
    optional('TRUST_PROXY', optional('NODE_ENV', 'development') === 'production' ? '1' : '0'),
    10
  ),

  // Auth-specific rate limiting (stricter)
  authRateLimit: {
    windowMs: parseInt(optional('AUTH_RATE_LIMIT_WINDOW_MS', '900000'), 10), // 15 min
    max: parseInt(optional('AUTH_RATE_LIMIT_MAX', '20'), 10), // 20 requests per window
  },
};

// Freeze so no one accidentally mutates config at runtime
Object.freeze(env);
Object.freeze(env.jwt);
Object.freeze(env.cloudinary);
Object.freeze(env.stripe);
Object.freeze(env.razorpay);
Object.freeze(env.smtp);
Object.freeze(env.integrations);
Object.freeze(env.rateLimit);
Object.freeze(env.corsOrigins);

export default env;
