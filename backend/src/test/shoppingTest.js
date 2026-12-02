/**
 * End-to-end test for Cart, Wishlist, Coupon modules.
 * Run: npm run test:shopping
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5054/api/v1';
let server;
let customerToken = '';
let adminToken = '';
let productId = '';
let product2Id = '';
let categoryId = '';
let cartItemId = '';
let couponId = '';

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
  // Setup: login admin + customer
  const aLogin = await request('POST', '/auth/login', { email: 'admin@budswiser.com', password: 'Admin@123456' });
  adminToken = aLogin.data.data?.accessToken;

  const cLogin = await request('POST', '/auth/login', { email: 'customer@test.com', password: 'NewPass@123' });
  customerToken = cLogin.data.data?.accessToken;
  assert(customerToken, 'Customer login successful');

  // Clean up
  await mongoose.model('Cart').deleteMany({});
  await mongoose.model('Wishlist').deleteMany({});
  await mongoose.model('Coupon').deleteMany({});
  await mongoose.model('Product').deleteMany({});
  await mongoose.model('Category').deleteMany({});

  // Create test data
  const cat = await request('POST', '/categories', { name: 'Phones' }, adminToken);
  categoryId = cat.data.data?._id;

  const p1 = await request('POST', '/products', {
    name: 'iPhone 16', regularPrice: 79999, salePrice: 74999,
    category: categoryId, stock: 50, status: 'active',
  }, adminToken);
  productId = p1.data.data?._id;

  const p2 = await request('POST', '/products', {
    name: 'Samsung S24', regularPrice: 69999, salePrice: 64999,
    category: categoryId, stock: 30, status: 'active',
  }, adminToken);
  product2Id = p2.data.data?._id;

  // ═════════════════════════════════════════════════
  console.log('\n══ CART TESTS ══\n');

  // Add to cart
  const add1 = await request('POST', '/cart/add', { product: productId, quantity: 2 }, customerToken);
  assert(add1.status === 200, 'Add to cart');
  assert(add1.data.data?.items?.length === 1, 'Cart has 1 item');
  cartItemId = add1.data.data?.items?.[0]?._id;

  // Add another product
  const add2 = await request('POST', '/cart/add', { product: product2Id, quantity: 1 }, customerToken);
  assert(add2.data.data?.items?.length === 2, 'Cart has 2 items');

  // Add same product again (should increment)
  const add3 = await request('POST', '/cart/add', { product: productId, quantity: 1 }, customerToken);
  const item1 = add3.data.data?.items?.find(i => i.product?._id === productId || i.product === productId);
  assert(item1?.quantity === 3, 'Quantity incremented to 3');

  // Get cart
  const cart = await request('GET', '/cart', null, customerToken);
  assert(cart.status === 200, 'Get cart');
  assert(cart.data.data?.items?.length === 2, 'Cart has 2 items');
  assert(cart.data.data?.totalItems === 4, `Total items: ${cart.data.data?.totalItems}`);
  assert(cart.data.data?.totalPrice > 0, `Total price: ₹${cart.data.data?.totalPrice}`);

  // Update quantity
  const updated = await request('PUT', `/cart/items/${cartItemId}`, { quantity: 5 }, customerToken);
  assert(updated.status === 200, 'Update quantity');

  // Remove item
  const removed = await request('DELETE', `/cart/items/${cartItemId}`, null, customerToken);
  assert(removed.status === 200, 'Remove item');
  assert(removed.data.data?.items?.length === 1, '1 item remaining');

  // Re-add for later tests
  await request('POST', '/cart/add', { product: productId, quantity: 2 }, customerToken);

  // Validate cart
  const validated = await request('POST', '/cart/validate', null, customerToken);
  assert(validated.status === 200, 'Validate cart');

  // Clear cart
  const cleared = await request('DELETE', '/cart/clear', null, customerToken);
  assert(cleared.status === 200, 'Clear cart');

  // Merge guest cart
  const merged = await request('POST', '/cart/merge', {
    items: [
      { product: productId, quantity: 3 },
      { product: product2Id, quantity: 1 },
    ],
  }, customerToken);
  assert(merged.status === 200, 'Merge guest cart');
  assert(merged.data.data?.items?.length === 2, 'Merged cart has 2 items');

  // ═════════════════════════════════════════════════
  console.log('\n══ WISHLIST TESTS ══\n');

  // Add to wishlist
  const wAdd = await request('POST', '/wishlist/add', { product: productId }, customerToken);
  assert(wAdd.status === 200, 'Add to wishlist');

  const wAdd2 = await request('POST', '/wishlist/add', { product: product2Id }, customerToken);
  assert(wAdd2.status === 200, 'Add second to wishlist');

  // Duplicate add should fail
  const wDup = await request('POST', '/wishlist/add', { product: productId }, customerToken);
  assert(wDup.status === 400, 'Duplicate add blocked');

  // Get wishlist
  const wishlist = await request('GET', '/wishlist', null, customerToken);
  assert(wishlist.status === 200, 'Get wishlist');
  assert(wishlist.data.data?.products?.length === 2, 'Wishlist has 2 products');

  // Move to cart
  const moved = await request('POST', `/wishlist/${product2Id}/move-to-cart`, null, customerToken);
  assert(moved.status === 200, 'Move to cart');
  assert(moved.data.data?.products?.length === 1, 'Wishlist now has 1 product');

  // Remove from wishlist
  const wRemove = await request('DELETE', `/wishlist/${productId}`, null, customerToken);
  assert(wRemove.status === 200, 'Remove from wishlist');
  assert(wRemove.data.data?.products?.length === 0, 'Wishlist empty');

  // ═════════════════════════════════════════════════
  console.log('\n══ COUPON TESTS ══\n');

  // Admin: create percentage coupon
  const c1 = await request('POST', '/coupons', {
    code: 'SAVE20', type: 'percentage', value: 20,
    minOrderAmount: 5000, maxDiscountAmount: 10000,
    description: '20% off, max ₹10000',
  }, adminToken);
  assert(c1.status === 201, 'Create percentage coupon');
  couponId = c1.data.data?._id;

  // Create fixed coupon
  const c2 = await request('POST', '/coupons', {
    code: 'FLAT500', type: 'fixed', value: 500,
    minOrderAmount: 2000,
  }, adminToken);
  assert(c2.status === 201, 'Create fixed coupon');

  // Create expired coupon
  await request('POST', '/coupons', {
    code: 'EXPIRED', type: 'percentage', value: 50,
    expiresAt: '2024-01-01T00:00:00.000Z',
  }, adminToken);

  // Create free shipping coupon
  await request('POST', '/coupons', {
    code: 'FREESHIP', type: 'free_shipping', value: 0,
    minOrderAmount: 1000,
  }, adminToken);

  // Duplicate code should fail
  const cDup = await request('POST', '/coupons', { code: 'SAVE20', type: 'fixed', value: 100 }, adminToken);
  assert(cDup.status === 409, 'Duplicate coupon code blocked');

  // List coupons (admin)
  const cList = await request('GET', '/coupons', null, adminToken);
  assert(cList.status === 200, 'List coupons');
  assert(cList.data.data?.data?.length === 4, `Has 4 coupons`);

  // Customer: validate coupon against cart
  // First make sure cart has items
  await request('DELETE', '/cart/clear', null, customerToken);
  await request('POST', '/cart/add', { product: productId, quantity: 1 }, customerToken);

  const cValid = await request('POST', '/coupons/validate', { code: 'SAVE20' }, customerToken);
  assert(cValid.status === 200, 'Validate SAVE20 coupon');
  assert(cValid.data.data?.discountAmount > 0, `Discount: ₹${cValid.data.data?.discountAmount}`);
  assert(cValid.data.data?.newTotal < cValid.data.data?.cartTotal, 'New total is less');

  // Validate expired coupon
  const cExpired = await request('POST', '/coupons/validate', { code: 'EXPIRED' }, customerToken);
  assert(cExpired.status === 400, 'Expired coupon rejected');

  // Validate invalid code
  const cInvalid = await request('POST', '/coupons/validate', { code: 'DOESNTEXIST' }, customerToken);
  assert(cInvalid.status === 404, 'Invalid code returns 404');

  // Update coupon
  const cUpdate = await request('PUT', `/coupons/${couponId}`, {
    maxDiscountAmount: 5000,
  }, adminToken);
  assert(cUpdate.status === 200, 'Update coupon');

  // Delete coupon
  await request('DELETE', `/coupons/${c2.data.data?._id}`, null, adminToken);
  const cDeleted = await request('GET', `/coupons/${c2.data.data?._id}`, null, adminToken);
  assert(cDeleted.status === 404, 'Coupon deleted');

  // Customer cannot access admin coupon routes
  const cNoPerm = await request('GET', '/coupons', null, customerToken);
  assert(cNoPerm.status === 403, 'Customer blocked from coupon list');

  console.log('\n══ ALL SHOPPING TESTS COMPLETE ══\n');
}

async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5054, async () => {
      console.log('Test server on port 5054');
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
