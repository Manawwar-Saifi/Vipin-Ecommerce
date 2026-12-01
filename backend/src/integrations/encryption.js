import crypto from 'crypto';
import env from '../config/env.js';

/**
 * AES-256-GCM encryption for admin-managed integration secrets.
 *
 * Master key comes from env.integrations.encryptionKey (64 hex chars = 32 bytes).
 * Each record uses its own 12-byte random IV; the auth tag and ciphertext are
 * stored together as base64 strings alongside the IV.
 *
 * Stored shape: { iv, tag, ct, keyVersion } — all base64 except keyVersion.
 */

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;

function loadKey(hex) {
  if (!hex) return null;
  const buf = Buffer.from(hex, 'hex');
  if (buf.length !== 32) {
    throw new Error(
      `Invalid encryption key length: expected 32 bytes (64 hex chars), got ${buf.length}`
    );
  }
  return buf;
}

const MASTER_KEY = loadKey(env.integrations.encryptionKey);
const PREVIOUS_KEY = loadKey(env.integrations.previousEncryptionKey);

if (!MASTER_KEY) {
  throw new Error('INTEGRATIONS_ENCRYPTION_KEY is required. Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
}

/**
 * Encrypt a plaintext string (or JSON-serialisable object).
 *
 * @param {string|object} plain
 * @returns {{ iv: string, tag: string, ct: string, keyVersion: number }}
 */
export function encrypt(plain) {
  const text = typeof plain === 'string' ? plain : JSON.stringify(plain);
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, MASTER_KEY, iv);
  const ct = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ct: ct.toString('base64'),
    keyVersion: 1,
  };
}

/**
 * Decrypt a record produced by `encrypt()`.
 * Tries MASTER_KEY first, then PREVIOUS_KEY (during rotation windows).
 *
 * @param {{ iv: string, tag: string, ct: string }} payload
 * @param {{ asObject?: boolean }} [opts]
 * @returns {string|object|null} — returns null if decryption fails (silent degrade)
 */
export function decrypt(payload, { asObject = true } = {}) {
  if (!payload || !payload.iv || !payload.tag || !payload.ct) return null;

  const iv = Buffer.from(payload.iv, 'base64');
  const tag = Buffer.from(payload.tag, 'base64');
  const ct = Buffer.from(payload.ct, 'base64');

  for (const key of [MASTER_KEY, PREVIOUS_KEY].filter(Boolean)) {
    try {
      const decipher = crypto.createDecipheriv(ALGO, key, iv);
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
      if (!asObject) return plain;
      try {
        return JSON.parse(plain);
      } catch {
        return plain;
      }
    } catch {
      // Try next key
    }
  }
  return null;
}

/**
 * Generate a fresh master key (helper for devops).
 * Usage: `node -e "import('./src/integrations/encryption.js').then(m => console.log(m.generateKey()))"`
 */
export function generateKey() {
  return crypto.randomBytes(32).toString('hex');
}
