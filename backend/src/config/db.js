import mongoose from 'mongoose';
import env from './env.js';

/**
 * MongoDB connection.
 *
 * Caches the connection across serverless invocations. On Vercel, every cold
 * Lambda starts a fresh module-load — but multiple warm invocations of the
 * same Lambda share `globalThis._mongoose` so we don't open a new connection
 * for every request. Without this, MongoDB Atlas connection limits get hit
 * fast under any traffic.
 *
 * On a long-running server (`npm run dev`), behaves identically: connect
 * once, cache, reuse.
 */

const MAX_RETRIES = 1;
const RETRY_DELAY_MS = 0;

// Global cache survives across warm invocations of a serverless function.
// Use globalThis so HMR in dev doesn't accidentally double-connect.
const cache = globalThis._mongoose || (globalThis._mongoose = { conn: null, promise: null });

async function connectDB() {
  // Already connected — reuse
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  // Connection in flight — await the same promise
  if (cache.promise) {
    return cache.promise;
  }

  cache.promise = (async () => {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const conn = await mongoose.connect(env.mongoUri, {
          // Tighter pool sizes for serverless — each Lambda holds a small pool
          maxPoolSize: 10,
          serverSelectionTimeoutMS: 3000,
        });

        console.log(`✓ MongoDB connected: ${conn.connection.host}`);

        mongoose.connection.on('disconnected', () => {
          console.log('✗ MongoDB disconnected');
          cache.conn = null;
          cache.promise = null;
        });
        mongoose.connection.on('error', (err) => {
          console.error('✗ MongoDB error:', err.message);
        });

        cache.conn = conn;
        return conn;
      } catch (err) {
        console.error(
          `✗ MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed:`,
          err.message
        );

        if (attempt === MAX_RETRIES) {
          cache.promise = null;
          throw new Error(`MongoDB connection failed after ${MAX_RETRIES} attempts`);
        }

        console.log(`  Retrying in ${RETRY_DELAY_MS / 1000}s...`);
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  })();

  return cache.promise;
}

export default connectDB;
