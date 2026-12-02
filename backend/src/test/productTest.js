/**
 * End-to-end test for Product module.
 * Run: npm run test:product
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5053/api/v1';
let server;
let adminToken = '';
let productId = '';
let variantId = '';
let categoryId = '';
let brandId = '';

const csrfOf = (t) => {
  try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).csrf || ''; } catch { return ''; }
};

async function request(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  // Mutations need the CSRF claim from the access token echoed back
  if (token) headers['X-CSRF-Token'] = csrfOf(token);
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();
  return { status: res.status, data };
}

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✓ ${testName}`);
  } else {
    console.log(`  ✗ ${testName}`);
    process.exitCode = 1;
  }
}

async function runTests() {
  // Login as admin
  const login = await request('POST', '/auth/login', {
    email: 'admin@budswiser.com', password: 'Admin@123456',
  });
  adminToken = login.data.data?.accessToken;
  assert(adminToken, 'Admin login successful');

  // Clean up
  await mongoose.model('Product').deleteMany({});
  await mongoose.model('Category').deleteMany({});
  await mongoose.model('Brand').deleteMany({});

  // Create category and brand for product references
  const cat = await request('POST', '/categories', { name: 'Electronics' }, adminToken);
  categoryId = cat.data.data?._id;
  const brand = await request('POST', '/brands', { name: 'Apple' }, adminToken);
  brandId = brand.data.data?._id;

  console.log('\n══ PRODUCT CRUD ══\n');

  // ── Create simple product ─────────────────────────────────────
  const p1 = await request('POST', '/products', {
    name: 'iPhone 16 Pro',
    regularPrice: 129900,
    salePrice: 119900,
    costPrice: 95000,
    category: categoryId,
    brand: brandId,
    tags: ['flagship', 'new-arrival'],
    sku: 'IPH16PRO',
    stock: 50,
    description: 'The latest iPhone with A18 Pro chip',
    shortDescription: 'iPhone 16 Pro - Titanium Design',
    status: 'active',
  }, adminToken);
  assert(p1.status === 201, 'Create product returns 201');
  assert(p1.data.data?.slug === 'iphone-16-pro', `Auto slug: ${p1.data.data?.slug}`);
  assert(p1.data.data?.salePrice === 119900, 'Sale price set');
  assert(p1.data.data?.category?.name === 'Electronics', 'Category populated');
  productId = p1.data.data?._id;

  // ── Create with custom slug ───────────────────────────────────
  const p2 = await request('POST', '/products', {
    name: 'Samsung Galaxy S24', slug: 'galaxy-s24',
    regularPrice: 79999, category: categoryId, brand: brandId,
    status: 'active',
  }, adminToken);
  assert(p2.status === 201, 'Create with custom slug');
  assert(p2.data.data?.slug === 'galaxy-s24', `Custom slug: ${p2.data.data?.slug}`);

  // ── Create draft product ──────────────────────────────────────
  const p3 = await request('POST', '/products', {
    name: 'MacBook Pro M4', regularPrice: 199900,
    category: categoryId, brand: brandId,
  }, adminToken);
  assert(p3.status === 201, 'Create draft product');
  assert(p3.data.data?.status === 'draft', 'Default status is draft');

  console.log('\n══ PUBLIC ENDPOINTS ══\n');

  // ── List active (public) — should NOT include draft ───────────
  const active = await request('GET', '/products');
  assert(active.status === 200, 'Get active products');
  assert(active.data.data?.data?.length === 2, `Active count: ${active.data.data?.data?.length} (excludes draft)`);

  // ── Admin: list all (includes draft) ──────────────────────────
  const all = await request('GET', '/products/admin/all', null, adminToken);
  assert(all.status === 200, 'Admin get all products');
  assert(all.data.data?.data?.length === 3, `All count: ${all.data.data?.data?.length} (includes draft)`);

  // ── Get by slug ───────────────────────────────────────────────
  const bySlug = await request('GET', '/products/slug/iphone-16-pro');
  assert(bySlug.status === 200, 'Get by slug');
  assert(bySlug.data.data?.name === 'iPhone 16 Pro', 'Correct product by slug');

  // ── Featured ──────────────────────────────────────────────────
  const feat = await request('GET', '/products/featured');
  assert(feat.status === 200, 'Get featured (empty initially)');

  // Toggle featured
  await request('PUT', `/products/${productId}/featured`, null, adminToken);
  const feat2 = await request('GET', '/products/featured');
  assert(feat2.data.data?.length === 1, 'Featured has 1 product after toggle');

  // ── Deals ─────────────────────────────────────────────────────
  const deals = await request('GET', '/products/deals');
  assert(deals.status === 200, 'Get deals');
  assert(deals.data.data?.length >= 1, 'iPhone is a deal (salePrice < regularPrice)');

  // ── Search ────────────────────────────────────────────────────
  const search = await request('GET', '/products?search=iphone');
  assert(search.status === 200, 'Search works');
  assert(search.data.data?.data?.length >= 1, 'Found iPhone via search');

  // ── Filter by category ────────────────────────────────────────
  const filtered = await request('GET', `/products?category=${categoryId}`);
  assert(filtered.status === 200, 'Filter by category');

  // ── Sort by price ─────────────────────────────────────────────
  const sorted = await request('GET', '/products?sort=regularPrice');
  assert(sorted.status === 200, 'Sort by price');

  // ── Price range ───────────────────────────────────────────────
  const priceRange = await request('GET', '/products?minPrice=50000&maxPrice=100000');
  assert(priceRange.status === 200, 'Price range filter');

  // ── Related products ──────────────────────────────────────────
  const related = await request('GET', `/products/${productId}/related`);
  assert(related.status === 200, 'Get related products');

  console.log('\n══ UPDATE & SLUG ══\n');

  // ── Update product ────────────────────────────────────────────
  const updated = await request('PUT', `/products/${productId}`, {
    name: 'iPhone 16 Pro Max', salePrice: 139900,
    metaTitle: 'Buy iPhone 16 Pro Max',
  }, adminToken);
  assert(updated.status === 200, 'Update product');
  assert(updated.data.data?.salePrice === 139900, 'Price updated');

  // ── Manual slug change ────────────────────────────────────────
  const slugChange = await request('PUT', `/products/${productId}`, {
    slug: 'iphone-16-pro-max',
  }, adminToken);
  assert(slugChange.data.data?.slug === 'iphone-16-pro-max', `Slug manually changed: ${slugChange.data.data?.slug}`);

  console.log('\n══ VARIANTS ══\n');

  // ── Add variant ───────────────────────────────────────────────
  const v1 = await request('POST', `/products/${productId}/variants`, {
    attributes: [{ key: 'Storage', value: '256GB' }, { key: 'Color', value: 'Natural Titanium' }],
    regularPrice: 129900, salePrice: 119900,
    sku: 'IPH16PM-256-NAT', stock: 25,
  }, adminToken);
  assert(v1.status === 201, 'Add variant');
  assert(v1.data.data?.name === '256GB / Natural Titanium', `Variant name auto-generated: ${v1.data.data?.name}`);
  variantId = v1.data.data?._id;

  // ── Add second variant ────────────────────────────────────────
  const v2 = await request('POST', `/products/${productId}/variants`, {
    attributes: [{ key: 'Storage', value: '512GB' }, { key: 'Color', value: 'Black Titanium' }],
    regularPrice: 149900, salePrice: 139900,
    sku: 'IPH16PM-512-BLK', stock: 15,
  }, adminToken);
  assert(v2.status === 201, 'Add second variant');

  // ── Update variant ────────────────────────────────────────────
  const vUpdate = await request('PUT', `/products/${productId}/variants/${variantId}`, {
    stock: 30, salePrice: 114900,
  }, adminToken);
  assert(vUpdate.status === 200, 'Update variant');
  assert(vUpdate.data.data?.stock === 30, 'Variant stock updated');
  assert(vUpdate.data.data?.salePrice === 114900, 'Variant price updated');

  // ── Bulk update variants ──────────────────────────────────────
  const bulk = await request('PUT', `/products/${productId}/variants/bulk`, {
    variants: [
      { _id: variantId, stock: 50 },
      { _id: v2.data.data?._id, salePrice: 134900 },
    ],
  }, adminToken);
  assert(bulk.status === 200, 'Bulk update variants');

  // ── Check product now has variants flag ───────────────────────
  const withVariants = await request('GET', `/products/${productId}`);
  assert(withVariants.data.data?.hasVariants === true, 'hasVariants flag set');
  assert(withVariants.data.data?.variants?.length === 2, 'Has 2 variants');
  assert(withVariants.data.data?.variantAttributes?.includes('Storage'), 'variantAttributes auto-populated');

  // ── Remove variant ────────────────────────────────────────────
  await request('DELETE', `/products/${productId}/variants/${variantId}`, null, adminToken);
  const afterRemove = await request('GET', `/products/${productId}`);
  assert(afterRemove.data.data?.variants?.length === 1, 'Variant removed, 1 remaining');

  console.log('\n══ DELETE ══\n');

  // ── Soft delete (archive) ─────────────────────────────────────
  const del = await request('DELETE', `/products/${productId}`, null, adminToken);
  assert(del.status === 200, 'Soft delete (archive)');
  const archived = await request('GET', `/products/${productId}`);
  assert(archived.data.data?.status === 'archived', 'Product archived');

  // ── Permission check ──────────────────────────────────────────
  const custLogin = await request('POST', '/auth/login', {
    email: 'customer@test.com', password: 'NewPass@123',
  });
  const custToken = custLogin.data.data?.accessToken;
  if (custToken) {
    const custCreate = await request('POST', '/products', {
      name: 'Hack', regularPrice: 100,
    }, custToken);
    assert(custCreate.status === 403, 'Customer blocked from creating product');
  }

  console.log('\n══ ALL PRODUCT TESTS COMPLETE ══\n');
}

async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5053, async () => {
      console.log('Test server on port 5053');
      await runTests();
      server.close();
      await mongoose.disconnect();
      process.exit(process.exitCode || 0);
    });
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
}

main();
