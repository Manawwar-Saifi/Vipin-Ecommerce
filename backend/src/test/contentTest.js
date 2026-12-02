/**
 * End-to-end test for Banner, Page, Collection, Settings modules.
 * Run: npm run test:content
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5057/api/v1';
let server, adminToken = '', customerToken = '';
let bannerId = '', pageId = '', collectionId = '', autoCollectionId = '';
let productId = '', product2Id = '', categoryId = '';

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
  if (condition) { console.log(`  ✓ ${testName}`); }
  else { console.log(`  ✗ ${testName}`); process.exitCode = 1; }
}

async function runTests() {
  const aLogin = await request('POST', '/auth/login', { email: 'admin@budswiser.com', password: 'Admin@123456' });
  adminToken = aLogin.data.data?.accessToken;
  const cLogin = await request('POST', '/auth/login', { email: 'customer@test.com', password: 'NewPass@123' });
  customerToken = cLogin.data.data?.accessToken;
  assert(adminToken && customerToken, 'Logins successful');

  // Clean
  for (const m of ['Banner', 'Page', 'Collection', 'Product', 'Category', 'Settings']) {
    if (mongoose.models[m]) await mongoose.model(m).deleteMany({});
  }

  // Test products for collection
  const cat = await request('POST', '/categories', { name: 'Electronics' }, adminToken);
  categoryId = cat.data.data?._id;
  const p1 = await request('POST', '/products', { name: 'iPhone', regularPrice: 79999, category: categoryId, status: 'active', tags: ['flagship'] }, adminToken);
  productId = p1.data.data?._id;
  const p2 = await request('POST', '/products', { name: 'Samsung', regularPrice: 69999, category: categoryId, status: 'active', tags: ['flagship'] }, adminToken);
  product2Id = p2.data.data?._id;

  // ═════════════════════════════════════════════════
  console.log('\n══ BANNER TESTS ══\n');

  const b1 = await request('POST', '/banners', { title: 'Summer Sale', position: 'hero', link: '/sale', sortOrder: 1 }, adminToken);
  assert(b1.status === 201, 'Create hero banner');
  bannerId = b1.data.data?._id;

  const b2 = await request('POST', '/banners', { title: 'New Arrivals', position: 'sidebar' }, adminToken);
  assert(b2.status === 201, 'Create sidebar banner');

  // Scheduled banner (future — should not show in active)
  await request('POST', '/banners', { title: 'Future Banner', position: 'hero', startDate: '2027-01-01T00:00:00Z' }, adminToken);

  // Public: get active banners
  const active = await request('GET', '/banners');
  assert(active.status === 200, 'Get active banners (public)');
  assert(active.data.data?.length === 2, `Active: ${active.data.data?.length} (excludes future)`);

  // Filter by position
  const heroes = await request('GET', '/banners?position=hero');
  assert(heroes.data.data?.length === 1, 'Filter hero banners');

  // Admin: get all
  const all = await request('GET', '/banners/all', null, adminToken);
  assert(all.data.data?.length === 3, 'Admin sees all 3 (including future)');

  // Update
  const bUpdate = await request('PUT', `/banners/${bannerId}`, { title: 'Mega Summer Sale' }, adminToken);
  assert(bUpdate.status === 200, 'Update banner');

  // Delete
  await request('DELETE', `/banners/${b2.data.data?._id}`, null, adminToken);
  const afterDel = await request('GET', '/banners/all', null, adminToken);
  assert(afterDel.data.data?.length === 2, 'Banner deleted');

  // ═════════════════════════════════════════════════
  console.log('\n══ PAGE TESTS ══\n');

  const pg1 = await request('POST', '/pages', { title: 'About Us', content: '<h1>About</h1><p>We are awesome</p>', isPublished: true }, adminToken);
  assert(pg1.status === 201, 'Create page');
  assert(pg1.data.data?.slug === 'about-us', `Slug: ${pg1.data.data?.slug}`);
  pageId = pg1.data.data?._id;

  const pg2 = await request('POST', '/pages', { title: 'Privacy Policy', slug: 'privacy', content: 'Privacy...', isPublished: true }, adminToken);
  assert(pg2.data.data?.slug === 'privacy', 'Custom slug');

  // Draft page
  await request('POST', '/pages', { title: 'Draft Page', content: 'WIP' }, adminToken);

  // Public: only published
  const published = await request('GET', '/pages');
  assert(published.data.data?.length === 2, 'Public sees 2 published');

  // By slug
  const bySlug = await request('GET', '/pages/slug/about-us');
  assert(bySlug.status === 200, 'Get page by slug');
  assert(bySlug.data.data?.title === 'About Us', 'Correct page');

  // Admin: all (including draft)
  const allPages = await request('GET', '/pages/all', null, adminToken);
  assert(allPages.data.data?.length === 3, 'Admin sees 3 (including draft)');

  // Update
  const pgUpdate = await request('PUT', `/pages/${pageId}`, { content: '<h1>Updated About</h1>' }, adminToken);
  assert(pgUpdate.status === 200, 'Update page');

  // Delete
  await request('DELETE', `/pages/${pageId}`, null, adminToken);
  const pagesAfter = await request('GET', '/pages/all', null, adminToken);
  assert(pagesAfter.data.data?.length === 2, 'Page deleted');

  // ═════════════════════════════════════════════════
  console.log('\n══ COLLECTION TESTS ══\n');

  // Manual collection
  const col1 = await request('POST', '/collections', { name: 'Staff Picks', type: 'manual' }, adminToken);
  assert(col1.status === 201, 'Create manual collection');
  assert(col1.data.data?.slug === 'staff-picks', `Slug: ${col1.data.data?.slug}`);
  collectionId = col1.data.data?._id;

  // Add products
  const addP = await request('POST', `/collections/${collectionId}/products`, { product: productId }, adminToken);
  assert(addP.status === 200, 'Add product to collection');

  await request('POST', `/collections/${collectionId}/products`, { product: product2Id }, adminToken);
  const colFull = await request('GET', `/collections/${collectionId}`, null, adminToken);
  assert(colFull.data.data?.products?.length === 2, 'Collection has 2 products');

  // Duplicate add
  const dup = await request('POST', `/collections/${collectionId}/products`, { product: productId }, adminToken);
  assert(dup.status === 400, 'Duplicate product blocked');

  // Remove product
  await request('DELETE', `/collections/${collectionId}/products/${productId}`, null, adminToken);
  const colAfter = await request('GET', `/collections/${collectionId}`, null, adminToken);
  assert(colAfter.data.data?.products?.length === 1, 'Product removed');

  // By slug (public)
  const colSlug = await request('GET', '/collections/slug/staff-picks');
  assert(colSlug.status === 200, 'Get collection by slug (public)');

  // Auto collection
  const autoCol = await request('POST', '/collections', {
    name: 'Flagship Phones', type: 'auto',
    rules: [{ field: 'tags', operator: 'in', value: ['flagship'] }],
  }, adminToken);
  assert(autoCol.status === 201, 'Create auto collection');
  autoCollectionId = autoCol.data.data?._id;

  // Sync auto collection
  const synced = await request('POST', `/collections/${autoCollectionId}/sync`, null, adminToken);
  assert(synced.status === 200, 'Sync auto collection');
  assert(synced.data.data?.products?.length === 2, `Auto synced: ${synced.data.data?.products?.length} products`);

  // Delete
  await request('DELETE', `/collections/${collectionId}`, null, adminToken);

  // ═════════════════════════════════════════════════
  console.log('\n══ SETTINGS TESTS ══\n');

  // Get default settings (auto-creates)
  const settings = await request('GET', '/settings');
  assert(settings.status === 200, 'Get settings (public)');
  assert(settings.data.data?.storeName === 'BudsWiser', `Default name: ${settings.data.data?.storeName}`);
  assert(settings.data.data?.currency === 'INR', 'Default currency: INR');

  // Update settings (admin)
  const sUpdate = await request('PUT', '/settings', {
    storeName: 'Nova Commerce',
    storeEmail: 'hello@budswiser.com',
    socialLinks: { instagram: 'https://instagram.com/budswiser' },
    maintenanceMode: false,
  }, adminToken);
  assert(sUpdate.status === 200, 'Update settings');
  assert(sUpdate.data.data?.storeName === 'Nova Commerce', 'Name updated');
  assert(sUpdate.data.data?.socialLinks?.instagram?.includes('instagram'), 'Social link saved');

  // Customer cannot update
  const custUpdate = await request('PUT', '/settings', { storeName: 'Hacked' }, customerToken);
  assert(custUpdate.status === 403, 'Customer blocked from settings update');

  // Re-fetch to verify persistence
  const s2 = await request('GET', '/settings');
  assert(s2.data.data?.storeName === 'Nova Commerce', 'Settings persisted');

  console.log('\n══ ALL CONTENT TESTS COMPLETE ══\n');
}

async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5057, async () => {
      console.log('Test server on port 5057');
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
