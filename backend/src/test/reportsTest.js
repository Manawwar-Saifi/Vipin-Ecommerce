/**
 * Integration tests for Reports module (CSV export).
 * Tests report generation, listing, and download.
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import testMongoUri from './testDb.js';
import { generateReport, listReports, getReport } from '../modules/reports/report.service.js';
import User from '../modules/auth/auth.model.js';
import Order from '../modules/order/order.model.js';

let adminUser;
let dbAvailable = false;

describe('Reports Module', () => {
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
      // Create an admin user for report generation
      adminUser = await User.create({
        firstName: 'Report',
        lastName: 'Admin',
        email: `report.admin.${Date.now()}@example.com`,
        password: 'TestPass123!',
        role: 'super_admin',
        permissions: [],
        isEmailVerified: true,
        isActive: true,
      });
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

  it('should generate an orders CSV report', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    // Create a test order
    await Order.create({
      orderNumber: 'ORD-TEST-001',
      user: adminUser._id,
      items: [],
      shippingAddress: { fullName: 'Test User', addressLine1: '123 Test St', city: 'Test City', state: 'Test State', postalCode: '12345', country: 'Test Country' },
      billingAddress: { fullName: 'Test User', addressLine1: '123 Test St', city: 'Test City', state: 'Test State', postalCode: '12345', country: 'Test Country' },
      shippingMethod: 'standard',
      subtotal: 100,
      discount: 0,
      shippingCost: 0,
      taxRate: 0,
      taxAmount: 0,
      total: 100,
      paymentMethod: 'cod',
      paymentStatus: 'pending',
      orderStatus: 'pending',
      statusHistory: [{ status: 'pending', note: 'Order placed' }],
    });

    const result = await generateReport(
      { type: 'orders', format: 'csv', filters: {} },
      adminUser._id
    );

    assert.ok(result, 'Report result should exist');
    assert.ok(result.content, 'Report content should exist');
    assert.ok(result.filename, 'Report filename should exist');
    assert.equal(result.mimeType, 'text/csv', 'MIME type should be CSV');
    assert.ok(result.content.includes('Order Number'), 'CSV should contain Order Number header');
    assert.ok(result.content.includes('ORD-TEST-001'), 'CSV should contain order number');
    assert.ok(result.report.rowCount >= 1, 'Report should have at least 1 row');
  });

  it('should generate a products CSV report', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const result = await generateReport(
      { type: 'products', format: 'csv', filters: {} },
      adminUser._id
    );

    assert.ok(result.content, 'Report content should exist');
    assert.ok(result.content.includes('Product Name'), 'CSV should contain Product Name header');
    assert.equal(result.mimeType, 'text/csv', 'MIME type should be CSV');
  });

  it('should generate a customers CSV report', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const result = await generateReport(
      { type: 'customers', format: 'csv', filters: {} },
      adminUser._id
    );

    assert.ok(result.content, 'Report content should exist');
    assert.ok(result.content.includes('First Name'), 'CSV should contain First Name header');
    assert.equal(result.mimeType, 'text/csv', 'MIME type should be CSV');
  });

  it('should generate a JSON report', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const result = await generateReport(
      { type: 'orders', format: 'json', filters: {} },
      adminUser._id
    );

    assert.ok(result.content, 'Report content should exist');
    assert.equal(result.mimeType, 'application/json', 'MIME type should be JSON');

    // Verify content is valid JSON
    const parsed = JSON.parse(result.content);
    assert.ok(Array.isArray(parsed), 'JSON content should be an array');
  });

  it('should list all reports', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    // Generate a report first
    await generateReport(
      { type: 'orders', format: 'csv', filters: {} },
      adminUser._id
    );

    const [reports, total] = await listReports({ page: 1, limit: 20 });

    assert.ok(Array.isArray(reports), 'Reports should be an array');
    assert.ok(total >= 1, 'Should have at least 1 report');
    assert.ok(reports[0].type, 'Report should have a type');
    assert.ok(reports[0].generatedBy, 'Report should have a generatedBy user');
  });

  it('should get a single report by ID', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const { report } = await generateReport(
      { type: 'orders', format: 'csv', filters: {} },
      adminUser._id
    );

    const fetched = await getReport(report._id);

    assert.ok(fetched, 'Fetched report should exist');
    assert.equal(fetched._id.toString(), report._id.toString(), 'Report IDs should match');
    assert.equal(fetched.type, 'orders', 'Report type should be orders');
  });

  it('should reject unsupported report type', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    await assert.rejects(
      generateReport({ type: 'invalid', format: 'csv', filters: {} }, adminUser._id),
      /Unsupported report type/
    );
  });

  it('answers 404 (not a crash) for an unknown report id', async () => {
    if (!dbAvailable) {
      console.log('  ⏭ Skipped: MongoDB unavailable');
      return;
    }

    const { getOne, download } = await import('../modules/reports/report.controller.js');
    const req = { params: { id: new mongoose.Types.ObjectId().toString() }, query: {} };
    for (const handler of [getOne, download]) {
      // asyncHandler passes errors to next(); a missing import would surface
      // here as a ReferenceError instead of a 404 ApiError
      const err = await new Promise((resolve) => {
        handler(req, { status: () => ({ json: () => resolve(null) }) }, resolve);
      });
      assert.strictEqual(err?.statusCode, 404, `expected 404, got ${err?.name}: ${err?.message}`);
    }
  });
});
