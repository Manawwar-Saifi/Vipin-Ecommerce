/**
 * Error & Performance Monitoring Utility.
 *
 * Provides a centralized place to capture errors and performance metrics.
 * If Sentry DSN is configured, errors are sent to Sentry. Otherwise,
 * errors are logged via the Pino logger.
 *
 * Usage:
 *   import { captureException, captureMessage, startTimer } from '../utils/monitor.js';
 *
 *   try { ... } catch (err) { captureException(err, { context: 'order-placement' }); }
 *
 *   const end = startTimer('db-query');
 *   await db.query();
 *   end();
 */

import logger from '../config/logger.js';

let sentry = null;

// Lazy-load Sentry only if DSN is configured
if (process.env.SENTRY_DSN) {
  try {
    // ES module: dynamic import (require() is not available here)
    const Sentry = await import('@sentry/node');
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    });
    sentry = Sentry;
  } catch {
    // Sentry not installed — fall back to logging
  }
}

/**
 * Capture an exception and send to monitoring.
 */
export const captureException = (err, context = {}) => {
  if (sentry) {
    sentry.captureException(err, { tags: context });
  }
  logger.error({ err, ...context }, 'Exception captured');
};

/**
 * Capture a message (non-error event).
 */
export const captureMessage = (message, level = 'info', context = {}) => {
  if (sentry) {
    sentry.captureMessage(message, level);
  }
  logger[level]({ ...context, message }, 'Monitoring event');
};

/**
 * Start a named timer for performance tracking.
 * Returns a function to stop the timer and log duration.
 *
 * Usage:
 *   const end = startTimer('razorpay-webhook');
 *   await handleWebhook();
 *   end({ status: 'success' });
 */
export const startTimer = (operation) => {
  const start = process.hrtime.bigint();
  const tags = { operation };

  return (context = {}) => {
    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1_000_000;
    logger.info({ ...tags, durationMs, ...context }, 'Operation completed');

    if (sentry) {
      sentry.captureMessage(`${operation} completed`, 'info', {
        tags: { ...tags, ...context },
        extra: { durationMs },
      });
    }
  };
};

export default { captureException, captureMessage, startTimer };
