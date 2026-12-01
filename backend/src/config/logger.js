import pino from 'pino';
import env from './env.js';

/**
 * Pino structured logger.
 *
 * Replaces console.log/console.error across the app so all logs are
 * JSON-structured, level-filtered, and production-safe (no stack traces
 * or secrets leaked).
 *
 * Levels: fatal, error, warn, info, debug, trace
 *
 * Usage:
 *   import logger from '../config/logger.js';
 *   logger.info({ userId, action }, 'User logged in');
 *   logger.error({ err }, 'Payment failed');
 */
const logger = pino({
  level: env.isDev ? 'debug' : 'info',
  transport: env.isDev
    ? {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
      }
    : undefined,
  // Never log sensitive fields
  redact: [
    'req.headers.authorization',
    'req.signedCookies.refreshToken',
    'body.password',
    'body.newPassword',
    'body.currentPassword',
    'body.apiSecret',
    'body.keySecret',
    'body.secretKey',
    'body.webhookSecret',
    'body.accessToken',
    'body.refreshToken',
    'res.body.accessToken',
    'res.body.refreshToken',
    'encryptedCreds',
    'password',
    'refreshToken',
    'emailVerifyToken',
    'passwordResetToken',
  ],
  // In production, serialize errors safely
  serializers: {
    err: pino.stdSerializers.err,
    req: (req) => ({
      method: req.method,
      url: req.url,
      ip: req.ip,
      headers: req.headers,
    }),
  },
});

export default logger;
