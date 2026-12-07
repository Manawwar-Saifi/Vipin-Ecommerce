/**
 * Test database guard.
 *
 * The test suites delete collections and even drop the whole database, so they
 * must never point at a real (dev / production) database.
 *
 * Resolution order:
 *   1. MONGO_URI_TEST  (recommended — a dedicated throwaway database)
 *   2. MONGO_URI       (only accepted when it points at THIS machine —
 *                       localhost / 127.0.0.1 / ::1 — and its database name
 *                       contains "test")
 *
 * A remote MONGO_URI (e.g. Atlas) is never used as a fallback, even when its
 * database happens to be called "test" — Atlas's default database name is
 * literally "test", so that alone would let the suites wipe a live store.
 *
 * If the resolved database name does not contain "test", or the fallback is
 * remote, the process exits before any connection is made.
 */
import env from '../config/env.js';

/** True when every host in a mongodb:// URI is this machine (never for mongodb+srv) */
export function isLocalUri(uri) {
  if (!/^mongodb:\/\//.test(uri)) return false; // +srv needs DNS → always remote
  const authority = uri.slice('mongodb://'.length).split('/')[0];
  const hosts = authority.slice(authority.lastIndexOf('@') + 1).split(',');
  return hosts.every((h) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(h));
}

/** Extract the database name from a MongoDB connection string. */
export function getDbName(uri) {
  const withoutScheme = uri.replace(/^mongodb(\+srv)?:\/\//, '');
  const slash = withoutScheme.indexOf('/');
  if (slash === -1) return '';
  return decodeURIComponent(withoutScheme.slice(slash + 1).split('?')[0] || '');
}

export const testMongoUri = process.env.MONGO_URI_TEST || env.mongoUri;

if (!process.env.MONGO_URI_TEST && !isLocalUri(testMongoUri)) {
  console.error(
    '\n✖ Refusing to run tests: MONGO_URI_TEST is not set and MONGO_URI points at a\n' +
      '  remote server (your real database). The suites delete data.\n' +
      '  Set MONGO_URI_TEST to a throwaway database whose name contains "test",\n' +
      '  e.g. MONGO_URI_TEST=mongodb://localhost:27017/vipin-ecomm-test\n'
  );
  process.exit(1);
}

const dbName = getDbName(testMongoUri);

if (!/test/i.test(dbName)) {
  console.error(
    '\n✖ Refusing to run tests: they delete data, and the target database ' +
      `("${dbName || '<default>'}") is not a test database.\n` +
      '  Set MONGO_URI_TEST to a throwaway database whose name contains "test",\n' +
      '  e.g. MONGO_URI_TEST=mongodb://localhost:27017/vipin-ecomm-test\n'
  );
  process.exit(1);
}

export default testMongoUri;
