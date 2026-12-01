import Integration from '../modules/integrations/integration.model.js';
import { decrypt } from './encryption.js';
import { getProvider } from './registry.js';

/**
 * Credential resolver — the single point that looks up "working creds" for a
 * provider. Fallback chain:
 *   1. Decrypted DB record (if enabled)
 *   2. provider.fromEnv() — mapped from env.js
 *   3. null — provider is not configured
 *
 * Results are cached in a Map. Calling `invalidate(id)` drops the cached
 * entry so the next call rebuilds from fresh DB state; this is what makes
 * admin saves take effect live without a server restart.
 *
 * The cache also stores built SDK clients (via `buildClient(creds)`) so
 * subsequent calls to `getClient(id)` are O(1).
 */

const credsCache = new Map();   // id -> { creds, source }
const clientCache = new Map();  // id -> built SDK instance

/**
 * Resolve credentials for a provider.
 *
 * @param {string} id
 * @returns {Promise<{ creds: object, source: 'db' | 'env' } | null>}
 */
export async function getCreds(id) {
  if (credsCache.has(id)) return credsCache.get(id);

  const provider = getProvider(id);
  if (!provider) return null;

  // 1) DB
  try {
    const record = await Integration.findOne({ providerId: id });
    if (record && record.enabled && record.encryptedCreds) {
      const decrypted = decrypt(record.encryptedCreds);
      if (decrypted && typeof decrypted === 'object') {
        const result = { creds: decrypted, source: 'db' };
        credsCache.set(id, result);
        return result;
      }
    }
  } catch (err) {
    // Swallow — fall back to env.
    // eslint-disable-next-line no-console
    console.warn(`[integrations] Failed to load DB creds for "${id}":`, err.message);
  }

  // 2) env fallback
  const envCreds = provider.fromEnv?.() || null;
  if (envCreds) {
    const result = { creds: envCreds, source: 'env' };
    credsCache.set(id, result);
    return result;
  }

  // 3) not configured
  credsCache.set(id, null);
  return null;
}

/**
 * Resolve creds *and* return a built SDK client via `provider.buildClient`.
 * Returns null if the provider is unconfigured.
 */
export async function getClient(id) {
  if (clientCache.has(id)) return clientCache.get(id);

  const resolved = await getCreds(id);
  if (!resolved) {
    clientCache.set(id, null);
    return null;
  }

  const provider = getProvider(id);
  let client = null;
  try {
    client = provider.buildClient(resolved.creds);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`[integrations] buildClient failed for "${id}":`, err.message);
    client = null;
  }
  clientCache.set(id, client);
  return client;
}

/**
 * Drop cached creds + client for a provider. Call this immediately after any
 * admin save so the next getCreds/getClient rebuilds from the fresh DB state.
 */
export function invalidate(id) {
  credsCache.delete(id);
  clientCache.delete(id);
}

/** Drop the entire cache (used by tests). */
export function invalidateAll() {
  credsCache.clear();
  clientCache.clear();
}
