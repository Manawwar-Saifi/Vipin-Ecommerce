/**
 * End-to-end test for Category, Brand, Tag modules.
 * Run: npm run test:catalog
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5052/api/v1';
let server;
let adminToken = '';
let categoryId = '';
let childCategoryId = '';
let brandId = '';
let tagId = '';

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
  await mongoose.model('Category').deleteMany({});
  await mongoose.model('Brand').deleteMany({});
  await mongoose.model('Tag').deleteMany({});

  // ═══════════════════════════════════════════════════
  console.log('\n══ CATEGORY TESTS ══\n');

  // Create parent category
  const cat1 = await request('POST', '/categories', {
    name: 'Electronics', description: 'Electronic items',
  }, adminToken);
  assert(cat1.status === 201, 'Create category returns 201');
  assert(cat1.data.data?.slug === 'electronics', `Slug auto-generated: ${cat1.data.data?.slug}`);
  categoryId = cat1.data.data?._id;

  // Create with custom slug
  const cat2 = await request('POST', '/categories', {
    name: 'Clothing & Fashion', slug: 'fashion',
  }, adminToken);
  assert(cat2.status === 201, 'Create with custom slug');
  assert(cat2.data.data?.slug === 'fashion', `Custom slug used: ${cat2.data.data?.slug}`);

  // Create child category
  const child = await request('POST', '/categories', {
    name: 'Smartphones', parent: categoryId,
  }, adminToken);
  assert(child.status === 201, 'Create child category');
  assert(child.data.data?.parent?._id === categoryId || child.data.data?.parent === categoryId, 'Parent set correctly');
  childCategoryId = child.data.data?._id;

  // Create grandchild
  const grandchild = await request('POST', '/categories', {
    name: 'Android Phones', parent: childCategoryId,
  }, adminToken);
  assert(grandchild.status === 201, 'Create grandchild category');

  // Get tree
  const tree = await request('GET', '/categories/tree');
  assert(tree.status === 200, 'Get tree returns 200');
  assert(tree.data.data?.length >= 2, `Tree has ${tree.data.data?.length} root categories`);
  const elecNode = tree.data.data?.find(c => c.name === 'Electronics');
  assert(elecNode?.children?.length >= 1, 'Electronics has children');

  // Get by slug
  const bySlug = await request('GET', '/categories/slug/electronics');
  assert(bySlug.status === 200, 'Get by slug works');
  assert(bySlug.data.data?.name === 'Electronics', 'Correct category by slug');

  // Get children
  const children = await request('GET', `/categories/${categoryId}/children`);
  assert(children.status === 200, 'Get children works');
  assert(children.data.data?.length >= 1, 'Has child categories');

  // Update category
  const updated = await request('PUT', `/categories/${categoryId}`, {
    name: 'Electronics & Gadgets', metaTitle: 'Shop Electronics',
  }, adminToken);
  assert(updated.status === 200, 'Update category works');
  assert(updated.data.data?.metaTitle === 'Shop Electronics', 'Meta title updated');

  // Update slug manually
  const slugUpdate = await request('PUT', `/categories/${categoryId}`, {
    slug: 'elec-gadgets',
  }, adminToken);
  assert(slugUpdate.data.data?.slug === 'elec-gadgets', `Slug manually changed: ${slugUpdate.data.data?.slug}`);

  // List with pagination
  const list = await request('GET', '/categories?page=1&limit=2');
  assert(list.status === 200, 'List with pagination works');
  assert(list.data.data?.pagination?.limit === 2, 'Pagination limit correct');

  // Search
  const search = await request('GET', '/categories?search=fashion');
  assert(search.status === 200, 'Search works');

  // Delete parent → children move up
  await request('DELETE', `/categories/${categoryId}`, null, adminToken);
  const orphan = await request('GET', `/categories/${childCategoryId}`);
  assert(orphan.data.data?.parent === null || orphan.data.data?.parent === undefined, 'Children moved to root after parent delete');

  // ═══════════════════════════════════════════════════
  console.log('\n══ BRAND TESTS ══\n');

  const brand1 = await request('POST', '/brands', {
    name: 'Apple', description: 'Think Different', website: 'https://apple.com',
  }, adminToken);
  assert(brand1.status === 201, 'Create brand returns 201');
  assert(brand1.data.data?.slug === 'apple', `Slug: ${brand1.data.data?.slug}`);
  brandId = brand1.data.data?._id;

  const brand2 = await request('POST', '/brands', {
    name: 'Samsung Electronics', slug: 'samsung',
  }, adminToken);
  assert(brand2.status === 201, 'Create brand with custom slug');
  assert(brand2.data.data?.slug === 'samsung', 'Custom slug used');

  const brandSlug = await request('GET', '/brands/slug/apple');
  assert(brandSlug.status === 200, 'Get brand by slug');

  const brandUpdate = await request('PUT', `/brands/${brandId}`, {
    description: 'Updated description',
  }, adminToken);
  assert(brandUpdate.status === 200, 'Update brand works');

  const brandList = await request('GET', '/brands');
  assert(brandList.status === 200, 'List brands works');
  assert(brandList.data.data?.data?.length >= 2, `Has ${brandList.data.data?.data?.length} brands`);

  await request('DELETE', `/brands/${brandId}`, null, adminToken);
  const deletedBrand = await request('GET', `/brands/${brandId}`);
  assert(deletedBrand.status === 404, 'Brand deleted (404)');

  // ═══════════════════════════════════════════════════
  console.log('\n══ TAG TESTS ══\n');

  const tag1 = await request('POST', '/tags', { name: 'Summer Sale' }, adminToken);
  assert(tag1.status === 201, 'Create tag returns 201');
  assert(tag1.data.data?.slug === 'summer-sale', `Slug: ${tag1.data.data?.slug}`);
  tagId = tag1.data.data?._id;

  const tag2 = await request('POST', '/tags', { name: 'New Arrival', slug: 'new' }, adminToken);
  assert(tag2.status === 201, 'Create tag with custom slug');
  assert(tag2.data.data?.slug === 'new', 'Custom slug used');

  const tagUpdate = await request('PUT', `/tags/${tagId}`, { name: 'Winter Sale' }, adminToken);
  assert(tagUpdate.status === 200, 'Update tag works');

  const tagList = await request('GET', '/tags');
  assert(tagList.status === 200, 'List tags works');

  await request('DELETE', `/tags/${tagId}`, null, adminToken);
  const deletedTag = await request('GET', `/tags/${tagId}`);
  assert(deletedTag.status === 404, 'Tag deleted (404)');

  // ═══════════════════════════════════════════════════
  console.log('\n══ PERMISSION TESTS ══\n');

  // Customer cannot create
  const custLogin = await request('POST', '/auth/login', {
    email: 'customer@test.com', password: 'NewPass@123',
  });
  const custToken = custLogin.data.data?.accessToken;
  if (custToken) {
    const custCreate = await request('POST', '/categories', { name: 'Hack' }, custToken);
    assert(custCreate.status === 403, 'Customer blocked from creating category (403)');
  } else {
    console.log('  ⚠ Skipping permission test (no customer user)');
  }

  // Public can read
  const pubList = await request('GET', '/categories');
  assert(pubList.status === 200, 'Public can read categories (no auth)');

  console.log('\n══ ALL CATALOG TESTS COMPLETE ══\n');
}

async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5052, async () => {
      console.log('Test server on port 5052');
      await runTests();
      server.close();
      await mongoose.disconnect();
      process.exit(process.exitCode || 0);
    });
  } catch (err) {
    console.error('Test failed:', err.message);
    process.exit(1);
  }
}

main();
