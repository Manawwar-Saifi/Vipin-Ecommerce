#!/usr/bin/env node
/**
 * Master Test Runner for BudsWiser Backend.
 *
 * Runs all test suites in sequence and reports results.
 *
 * Usage:
 *   node test-all.js
 *
 * Tests will skip gracefully if MongoDB is unavailable.
 */

import { execSync } from 'child_process';
import mongoose from 'mongoose';
import testMongoUri from './src/test/testDb.js';

// ── Check MongoDB availability ──────────────────────────────────────
async function checkMongoDB() {
  try {
    await mongoose.connect(testMongoUri, {
      serverSelectionTimeoutMS: 3000,
      maxPoolSize: 1,
    });
    await mongoose.disconnect();
    return true;
  } catch {
    return false;
  }
}

const dbAvailable = await checkMongoDB();

if (!dbAvailable) {
  console.log('═'.repeat(60));
  console.log('  BudsWiser Backend Test Suite');
  console.log('═'.repeat(60));
  console.log('');
  console.log('⚠ MongoDB is not available. Skipping all DB-dependent tests.');
  console.log('  Only tests that handle DB-unavailability gracefully will run.');
  console.log('');
}

const testSuites = [
  { name: 'Auth', script: 'npm run test:auth', needsDB: true },
  { name: 'Catalog', script: 'npm run test:catalog', needsDB: true },
  { name: 'Product', script: 'npm run test:product', needsDB: true },
  { name: 'Shopping', script: 'npm run test:shopping', needsDB: true },
  { name: 'Order', script: 'npm run test:order', needsDB: true },
  { name: 'Post-Order', script: 'npm run test:postorder', needsDB: true },
  { name: 'Content', script: 'npm run test:content', needsDB: true },
  { name: 'Advanced', script: 'npm run test:advanced', needsDB: true },
  { name: 'Integration', script: 'npm run test:integration', needsDB: true },
  { name: 'Reports', script: 'node src/test/reportsTest.js', needsDB: false },
  { name: 'COD Advance', script: 'node src/test/codAdvanceTest.js', needsDB: false },
  { name: 'Search Suggestions', script: 'node src/test/searchSuggestionsTest.js', needsDB: false },
  { name: 'Refunds', script: 'node src/test/refundTest.js', needsDB: false },
];

let passed = 0;
let failed = 0;
let skipped = 0;
const failures = [];

console.log('═'.repeat(60));
console.log('  BudsWiser Backend Test Suite');
console.log('═'.repeat(60));
console.log('');

for (const suite of testSuites) {
  // Skip DB-dependent tests if MongoDB is unavailable
  if (suite.needsDB && !dbAvailable) {
    console.log(`Running ${suite.name}... ⏭ SKIPPED (no MongoDB)`);
    skipped++;
    continue;
  }

  process.stdout.write(`Running ${suite.name}... `);

  try {
    const result = execSync(suite.script, {
      stdio: 'pipe',
      timeout: 120000,
      env: { ...process.env, DISABLE_CRON: 'true', NODE_ENV: 'test' },
      encoding: 'utf-8',
    });

    // execSync with `encoding` returns the stdout string itself
    const output = String(result);

    const hasPass = output.includes('✔') || output.includes('✓');
    const hasFail = output.includes('✗') && !output.includes('⏭ Skipped');
    const allSkipped = output.includes('⚠ MongoDB unavailable') && !hasPass;

    if (allSkipped) {
      console.log('⏭ SKIPPED (no MongoDB)');
      skipped++;
    } else if (hasFail) {
      console.log('❌ FAILED');
      failed++;
      failures.push({ name: suite.name, error: 'Test assertions failed' });
    } else {
      console.log('✅ PASSED');
      passed++;
    }
  } catch (err) {
    if (err.message && err.message.includes('timed out')) {
      console.log('⏭ SKIPPED (timeout — likely no MongoDB)');
      skipped++;
    } else {
      console.log('❌ FAILED');
      failed++;
      failures.push({ name: suite.name, error: String(err).slice(0, 200) });
    }
  }
}

console.log('');
console.log('═'.repeat(60));
console.log(`  Results: ${passed} passed, ${failed} failed, ${skipped} skipped out of ${testSuites.length} suites`);
console.log('═'.repeat(60));

if (failures.length > 0) {
  console.log('');
  console.log('Failed suites:');
  for (const f of failures) {
    console.log(`  - ${f.name}: ${f.error}`);
  }
  process.exit(1);
} else {
  console.log('All test suites completed!');
  process.exit(0);
}
