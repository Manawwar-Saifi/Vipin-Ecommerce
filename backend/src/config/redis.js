import Redis from 'ioredis';
import env from './env.js';

/**
 * Redis connection with graceful fallback.
 *
 * If Redis is unavailable, all operations degrade to no-ops so the app
 * continues to work without caching. This is important for serverless
 * deployments (Vercel) where Redis may not be configured.
 */

let client = null;
let isConnected = false;
let hasLoggedError = false;

// Stop reconnecting after this many attempts — a missing local Redis would
// otherwise log an error every second for the lifetime of the process.
const MAX_RETRIES = 4;

export const connectRedis = async () => {
  if (!env.redisUrl || env.redisUrl.includes('localhost') && env.isProd) {
    // Skip Redis in production unless explicitly configured
    return null;
  }

  try {
    client = new Redis(env.redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      enableOfflineQueue: false,
      retryStrategy: (times) => (times >= MAX_RETRIES ? null : Math.min(times * 500, 5000)),
    });

    client.on('connect', () => {
      isConnected = true;
      hasLoggedError = false;
      // eslint-disable-next-line no-console
      console.log('✓ Redis connected');
    });

    client.on('error', (err) => {
      isConnected = false;
      // Log once — repeated reconnect attempts would otherwise flood the console.
      if (!hasLoggedError) {
        hasLoggedError = true;
        // eslint-disable-next-line no-console
        console.warn(
          '[redis] Unavailable:',
          err.code || err.message || 'connection failed',
          '— caching disabled. Start Redis (or remove REDIS_URL from .env) to silence this.'
        );
      }
    });

    await client.connect();
    return client;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[redis] Failed to connect — caching disabled:', err.message);
    client = null;
    isConnected = false;
    return null;
  }
};

export const getRedis = () => client;

export const isRedisConnected = () => isConnected;

/**
 * Get a value from Redis cache.
 * Returns null if Redis is unavailable or key doesn't exist.
 */
export const cacheGet = async (key) => {
  if (!isConnected || !client) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

/**
 * Set a value in Redis cache with TTL in seconds.
 */
export const cacheSet = async (key, value, ttl = 300) => {
  if (!isConnected || !client) return null;
  try {
    await client.setex(key, ttl, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

/**
 * Delete a key from Redis cache.
 */
export const cacheDel = async (key) => {
  if (!isConnected || !client) return null;
  try {
    await client.del(key);
    return true;
  } catch {
    return false;
  }
};

/**
 * Delete keys matching a pattern (for cache invalidation).
 */
export const cacheDelPattern = async (pattern) => {
  if (!isConnected || !client) return null;
  try {
    const keys = await client.keys(pattern);
    if (keys.length > 0) {
      await client.del(...keys);
    }
    return keys.length;
  } catch {
    return 0;
  }
};

export default { connectRedis, getRedis, isRedisConnected, cacheGet, cacheSet, cacheDel, cacheDelPattern };
