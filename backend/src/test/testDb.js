/**
 * Test database guard.
 *
 * The test suites delete collections and even drop the whole database, so they
 * must never point at a real (dev / production) database.
 *
 * Resolution order:
 *   1. MONGO_URI_TEST  (recommended — a dedicated throwaway database)
 *   2. MONGO_URI       (only accepted when its database name contains "test")
 *
 * If the resolved database name does not contain "test", the process exits
 * before any connection is made.
 */
import env from '../config/env.js';

/** Extract the database name from a MongoDB connection string. */
export function getDbName(uri) {
  const withoutScheme = uri.replace(/^mongodb(\+srv)?:\/\//, '');
  const slash = withoutScheme.indexOf('/');
  if (slash === -1) return '';
  return decodeURIComponent(withoutScheme.slice(slash + 1).split('?')[0] || '');
}

export const testMongoUri = process.env.MONGO_URI_TEST || env.mongoUri;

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
