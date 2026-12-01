/**
 * Vitest setup file — runs before each test file.
 * Sets NODE_ENV=test and disables cron jobs.
 */

process.env.NODE_ENV = 'test';
process.env.DISABLE_CRON = 'true';

// Silence console output during tests unless a test fails
const origError = console.error;
const origWarn = console.warn;
console.error = (...args) => {
  if (process.env.DEBUG !== 'true') return;
  origError(...args);
};
console.warn = (...args) => {
  if (process.env.DEBUG !== 'true') return;
  origWarn(...args);
};
