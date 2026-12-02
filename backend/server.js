import env from './src/config/env.js';
import connectDB from './src/config/db.js';
import app from './app.js';
import { initIntegrations } from './src/integrations/index.js';
import { connectRedis } from './src/config/redis.js';
import { startCronJobs, stopCronJobs } from './src/utils/cron.js';

/**
 * Long-running server entry point.
 *
 * Used by `npm run dev` and `npm start` for traditional hosting (your laptop,
 * Render, Railway, EC2, etc.). On Vercel serverless this file is NEVER
 * invoked — `api/index.js` is the entry instead, which only initialises the
 * Express app and connects to Mongo lazily on each request.
 *
 * 1. Connects to MongoDB
 * 2. Initializes integration provider registry
 * 3. Starts Express server
 * 4. Starts cron jobs (unless DISABLE_CRON=true or running on Vercel)
 */
async function startServer() {
  await connectDB();
  await connectRedis();
  await initIntegrations();

  const server = app.listen(env.port, () => {
    console.log(`✓ Server running on port ${env.port} [${env.nodeEnv}]`);
    console.log(`  API: http://localhost:${env.port}/api/v1`);
    console.log(`  Health: http://localhost:${env.port}/api/v1/health`);
  });

  // Cron only runs in long-running environments. On Vercel, scheduled jobs
  // are migrated to Vercel Cron Jobs (see vercel.json + api/cron/*.js).
  if (!env.disableCron && env.nodeEnv !== 'test' && !process.env.VERCEL) {
    startCronJobs();
  }

  // Graceful shutdown: stop cron, stop accepting requests, then exit.
  // (Registering these handlers replaces Node's default exit, so we must exit.)
  const shutdown = (signal) => {
    console.log(`\n${signal} received — shutting down`);
    stopCronJobs();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref(); // don't hang on keep-alive sockets
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (err) => {
    console.error('✗ UNHANDLED REJECTION:', err.message);
    server.close(() => process.exit(1));
  });

  process.on('uncaughtException', (err) => {
    console.error('✗ UNCAUGHT EXCEPTION:', err.message);
    process.exit(1);
  });
}

// Only auto-start when run directly. Importing this file (e.g. from a
// Vercel handler) should not boot a server.
const isMainModule = import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`;
if (isMainModule || process.argv[1]?.endsWith('server.js')) {
  startServer();
}
