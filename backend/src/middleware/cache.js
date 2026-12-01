import { cacheGet, cacheSet, cacheDelPattern } from '../config/redis.js';

/**
 * Express cache middleware for GET routes.
 *
 * Caches successful GET responses in Redis with a configurable TTL.
 * Automatically invalidates on write operations when used with
 * cacheDelPattern in controllers.
 *
 * Usage:
 *   // Cache product list for 5 minutes
 *   router.get('/', cache('products:list', 300), getProducts);
 *
 *   // Invalidate on product create/update/delete
 *   await cacheDelPattern('products:*');
 */

const generateKey = (prefix, req) => {
  const query = JSON.stringify(req.query);
  return `${prefix}:${req.originalUrl}:${query}`;
};

export const cache = (prefix, ttlSeconds = 300) => {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const key = generateKey(prefix, req);

    try {
      const cached = await cacheGet(key);
      if (cached !== null) {
        // Set a header so clients know it's from cache
        res.set('X-Cache', 'HIT');
        return res.status(200).json(cached);
      }
    } catch {
      // Cache read failed — proceed to controller
    }

    // Intercept res.json to cache the response
    const originalJson = res.json.bind(res);
    res.json = function (body) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cacheSet(key, body, ttlSeconds).catch(() => {});
      }
      res.set('X-Cache', 'MISS');
      return originalJson(body);
    };

    next();
  };
};

/**
 * Cache invalidation helper — call after write operations.
 *
 * Usage:
 *   await invalidateCache('products:*');
 */
export const invalidateCache = async (pattern) => {
  return cacheDelPattern(pattern);
};

export default { cache, invalidateCache };
