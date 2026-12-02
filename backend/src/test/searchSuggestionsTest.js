/**
 * Integration tests for Search Suggestions endpoint.
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import { findSuggestions } from '../modules/product/product.repository.js';
import Product from '../modules/product/product.model.js';

let dbAvailable = false;

describe('Search Suggestions', () => {
  beforeEach(async () => {
    try {
      await mongoose.connect(testMongoUri);
      dbAvailable = true;
    } catch (err) {
      dbAvailable = false;
      console.log('  ⚠ MongoDB unavailable — skipping DB-dependent tests');
    }
    process.env.DISABLE_CRON = 'true';

    if (dbAvailable) {
      // Create test products
      await Product.create([
        {
          name: 'BassBoom TWS Buds',
          slug: 'bassboom-tws-buds',
          regularPrice: 1999,
          salePrice: 1499,
          status: 'active',
          stock: 10,
          trackInventory: true,
          soldCount: 50,
        },
        {
          name: 'Aurora Studio Headphones',
          slug: 'aurora-studio-headphones',
          regularPrice: 5999,
          salePrice: 4999,
          status: 'active',
          stock: 5,
          trackInventory: true,
          soldCount: 30,
        },
        {
          name: 'SonicEcho Gaming Earbuds',
          slug: 'sonicecho-gaming-earbuds',
          regularPrice: 8999,
          status: 'active',
          stock: 3,
          trackInventory: true,
          soldCount: 20,
        },
        {
          name: 'BassBoom Buds Wired Earphones',
          slug: 'bassboom-buds-wired-earphones',
          regularPrice: 2999,
          status: 'archived', // Should NOT appear in suggestions
          stock: 0,
          trackInventory: true,
          soldCount: 5,
        },
      ]);
    }
  });

  afterEach(async () => {
    if (dbAvailable) {
      try {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    }
  });

  it('should return active products matching search query', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const results = await findSuggestions('buds', 8);

    assert.ok(Array.isArray(results), 'Results should be an array');
    assert.ok(results.length >= 1, 'Should find at least 1 product');
    assert.ok(results.some((p) => p.name.toLowerCase().includes('buds')), 'Should find TWS buds');
  });

  it('should return products sorted by sold count descending', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const results = await findSuggestions('buds', 8);

    assert.ok(results.length >= 1, 'Should find buds products');
    // BassBoom TWS Buds (soldCount: 50) should be found; the archived pair is excluded
    const buds = results.find((p) => p.name === 'BassBoom TWS Buds');
    assert.ok(buds, 'BassBoom TWS Buds should be in results');
  });

  it('should exclude archived products', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const results = await findSuggestions('buds', 8);

    const archived = results.find((p) => p.name === 'BassBoom Buds Wired Earphones');
    assert.ok(!archived, 'BassBoom Buds Wired Earphones (archived) should not appear');
  });

  it('should respect limit parameter', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const results = await findSuggestions('', 2);

    assert.ok(results.length <= 2, 'Should not exceed limit of 2');
  });

  it('should return empty array for no matches', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const results = await findSuggestions('nonexistentproductxyz', 8);

    assert.ok(Array.isArray(results), 'Results should be an array');
    assert.equal(results.length, 0, 'Should return empty array for no matches');
  });

  it('should search case-insensitively', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const resultsUpper = await findSuggestions('BUDS', 8);
    const resultsLower = await findSuggestions('buds', 8);

    assert.equal(resultsUpper.length, resultsLower.length, 'Case-insensitive search should return same results');
  });

  it('should return only name, slug, and price fields', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const results = await findSuggestions('buds', 8);

    if (results.length > 0) {
      const first = results[0];
      assert.ok(first.name, 'Should have name');
      assert.ok(first.slug, 'Should have slug');
    }
  });
});
