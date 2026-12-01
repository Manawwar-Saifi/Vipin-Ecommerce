import * as activityLog from '../modules/activityLog/activityLog.service.js';

/**
 * Activity logger middleware.
 *
 * Wrap a route with `activityLogger({ action, entity })` to capture:
 *  - who did it (req.user._id)
 *  - what they did (action)
 *  - which entity it touched
 *  - their IP + user agent (for audit trails)
 *
 * Secrets are automatically redacted from req.body before logging so
 * encrypted integration payloads never leak.
 *
 * Usage:
 *   router.put('/integrations/:providerId',
 *     auth, activityLogger({ action: 'integration.update', entity: 'integration' }),
 *     ctrl.save);
 */

const SECRET_KEYS = [
  'password', 'pass', 'secret', 'apiSecret', 'keySecret', 'secretKey',
  'webhookSecret', 'token', 'accessToken', 'refreshToken', 'apiKey',
  'cloudName', // not secret but high-risk if leaked publicly
];

/**
 * Deep-redact a value, replacing any field whose key matches SECRET_KEYS.
 */
function redact(obj, depth = 0) {
  if (depth > 4 || obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map((v) => redact(v, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SECRET_KEYS.some((s) => k.toLowerCase().includes(s.toLowerCase()))) {
      out[k] = '••••••';
    } else if (v && typeof v === 'object') {
      out[k] = redact(v, depth + 1);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function activityLogger({ action, entity }) {
  return (req, res, next) => {
    // Only log on successful responses (2xx)
    const originalJson = res.json.bind(res);
    res.json = function (body) {
      if (res.statusCode >= 200 && res.statusCode < 300 && req.user?._id) {
        // Fire-and-forget — never block the response
        activityLog
          .log({
            userId: req.user._id,
            action,
            entity,
            entityId: req.params?.providerId || req.params?.id || null,
            description: `${req.method} ${req.originalUrl}`,
            oldValue: null,
            newValue: redact(req.body || {}),
            req,
          })
          .catch((err) => {
            // eslint-disable-next-line no-console
            console.error('[activityLogger] failed to log:', err.message);
          });
      }
      return originalJson(body);
    };
    next();
  };
}

export default activityLogger;
