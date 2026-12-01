import ApiError from '../../utils/ApiError.js';
import { encrypt, decrypt } from '../../integrations/encryption.js';
import {
  getProvider, listProviders, serializeProvider,
} from '../../integrations/registry.js';
import * as resolver from '../../integrations/resolver.js';
import * as repo from './integration.repository.js';

/**
 * Mask a creds object: replace every `secretField` with "••••••" so the
 * frontend can render it without exposing the plaintext.
 */
function maskCreds(creds, secretFields = []) {
  if (!creds || typeof creds !== 'object') return {};
  const out = { ...creds };
  for (const key of secretFields) {
    if (out[key]) out[key] = '••••••';
  }
  return out;
}

/**
 * List every registered provider with its current stored status.
 * Includes: provider metadata (fields, label), saved creds (masked), enabled,
 * source ("db" | "env" | "none"), last test outcome.
 */
export async function list() {
  const providers = listProviders();
  const records = await repo.findAll();
  const recordMap = new Map(records.map((r) => [r.providerId, r]));

  return providers.map((p) => {
    const record = recordMap.get(p.id);
    const base = serializeProvider(p);
    if (record) {
      const decrypted = decrypt(record.encryptedCreds);
      return {
        ...base,
        enabled: record.enabled,
        configured: true,
        source: 'db',
        creds: maskCreds(decrypted || {}, p.secretFields),
        lastTestedAt: record.lastTestedAt,
        lastTestStatus: record.lastTestStatus,
        lastTestMessage: record.lastTestMessage,
        updatedAt: record.updatedAt,
      };
    }
    // Fallback to env
    const envCreds = p.fromEnv?.() || null;
    return {
      ...base,
      enabled: Boolean(envCreds),
      configured: Boolean(envCreds),
      source: envCreds ? 'env' : 'none',
      creds: envCreds ? maskCreds(envCreds, p.secretFields) : {},
      lastTestedAt: null,
      lastTestStatus: null,
      lastTestMessage: '',
      updatedAt: null,
    };
  });
}

export async function get(providerId) {
  const provider = getProvider(providerId);
  if (!provider) throw ApiError.notFound(`Unknown integration: ${providerId}`);

  const record = await repo.findByProviderId(providerId);
  const base = serializeProvider(provider);

  if (record) {
    const decrypted = decrypt(record.encryptedCreds);
    return {
      ...base,
      enabled: record.enabled,
      configured: true,
      source: 'db',
      creds: maskCreds(decrypted || {}, provider.secretFields),
      lastTestedAt: record.lastTestedAt,
      lastTestStatus: record.lastTestStatus,
      lastTestMessage: record.lastTestMessage,
    };
  }

  const envCreds = provider.fromEnv?.() || null;
  return {
    ...base,
    enabled: Boolean(envCreds),
    configured: Boolean(envCreds),
    source: envCreds ? 'env' : 'none',
    creds: envCreds ? maskCreds(envCreds, provider.secretFields) : {},
    lastTestedAt: null,
    lastTestStatus: null,
    lastTestMessage: '',
  };
}

/**
 * Merge incoming creds with the existing DB record, replacing only fields
 * that the admin actually sent. Secret fields sent as "••••••" are treated
 * as "keep existing value" so the UI can leave them masked on save.
 */
async function mergeWithExisting(providerId, incoming, secretFields) {
  const record = await repo.findByProviderId(providerId);
  const existing = record ? decrypt(record.encryptedCreds) || {} : {};
  const merged = { ...existing };

  for (const [k, v] of Object.entries(incoming || {})) {
    if (secretFields.includes(k) && (v === '••••••' || v === undefined || v === '')) {
      // Leave existing secret alone
      continue;
    }
    merged[k] = v;
  }
  return merged;
}

export async function save(providerId, { creds, enabled = true }, userId) {
  const provider = getProvider(providerId);
  if (!provider) throw ApiError.notFound(`Unknown integration: ${providerId}`);

  const merged = await mergeWithExisting(providerId, creds || {}, provider.secretFields || []);

  const err = provider.validate?.(merged);
  if (err) throw ApiError.badRequest(err);

  const encryptedCreds = encrypt(merged);

  const record = await repo.upsert(providerId, {
    enabled,
    encryptedCreds,
    updatedBy: userId || null,
  });

  // Critical: drop any cached creds + SDK client so the next call rebuilds.
  resolver.invalidate(providerId);

  return get(providerId);
}

export async function test(providerId, overrideCreds = null) {
  const provider = getProvider(providerId);
  if (!provider) throw ApiError.notFound(`Unknown integration: ${providerId}`);

  let creds = overrideCreds;
  if (!creds) {
    const resolved = await resolver.getCreds(providerId);
    creds = resolved?.creds || null;
  }

  if (!creds) {
    return {
      ok: false,
      message: `${provider.label} is not configured — save credentials first.`,
    };
  }

  const err = provider.validate?.(creds);
  if (err) return { ok: false, message: err };

  let result;
  try {
    result = await provider.test(creds);
  } catch (e) {
    result = { ok: false, message: e.message || 'Test failed' };
  }

  // Persist the last test outcome if we have a DB record
  const record = await repo.findByProviderId(providerId);
  if (record) {
    record.lastTestedAt = new Date();
    record.lastTestStatus = result.ok ? 'ok' : 'failed';
    record.lastTestMessage = result.message || '';
    await record.save();
  }

  return result;
}
