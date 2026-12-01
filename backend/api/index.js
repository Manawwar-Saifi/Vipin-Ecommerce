/**
 * Vercel serverless entry point.
 *
 * Vercel discovers files under `api/` and turns each into a Lambda. This
 * file forwards every request into the Express app exported from `app.js`.
 *
 * On the FIRST request after a cold start:
 *   1. Mongoose connects (cached on globalThis after this point)
 *   2. The integrations registry boots (loads provider adapters)
 * Subsequent warm invocations skip both steps.
 *
 * Cron is NOT started here — Vercel Cron Jobs invoke dedicated handlers
 * under api/cron/*.js on their own schedule (see vercel.json).
 */
import app from '../app.js';
import connectDB from '../src/config/db.js';
import { initIntegrations } from '../src/integrations/index.js';

// Boot promise — shared across warm invocations of this Lambda.
let bootPromise = null;
function boot() {
  if (!bootPromise) {
    bootPromise = (async () => {
      await connectDB();
      await initIntegrations();
    })();
  }
  return bootPromise;
}

export default async function handler(req, res) {
  try {
    await boot();
  } catch (err) {
    console.error('[vercel] boot failed:', err.message);
    res.status(503).json({
      success: false,
      statusCode: 503,
      message: 'Service temporarily unavailable',
    });
    return;
  }
  return app(req, res);
}
