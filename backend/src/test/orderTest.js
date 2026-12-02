/**
 * End-to-end test for Shipping, Tax, Order, Payment modules.
 * Run: npm run test:order
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5055/api/v1';
let server;
let customerToken = '', adminToken = '';
let productId = '', product2Id = '', categoryId = '';
let orderId = '', orderNumber = '';
let shippingId = '';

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
  // Login
  const aLogin = await request('POST', '/auth/login', { email: 'admin@budswiser.com', password: 'Admin@123456' });
  adminToken = aLogin.data.data?.accessToken;
  const cLogin = await request('POST', '/auth/login', { email: 'customer@test.com', password: 'NewPass@123' });
  customerToken = cLogin.data.data?.accessToken;
  assert(customerToken && adminToken, 'Both logins successful');

  // Clean
  for (const m of ['Order', 'Payment', 'Cart', 'Coupon', 'Product', 'Category', 'Shipping', 'Tax']) {
    if (mongoose.models[m]) await mongoose.model(m).deleteMany({});
  }

  // Setup: category, products, shipping
  const cat = await request('POST', '/categories', { name: 'Phones' }, adminToken);
  categoryId = cat.data.data?._id;

  const p1 = await request('POST', '/products', {
    name: 'iPhone 16', regularPrice: 79999, salePrice: 74999,
    category: categoryId, stock: 50, status: 'active', weight: 0.2,
  }, adminToken);
  productId = p1.data.data?._id;

  const p2 = await request('POST', '/products', {
    name: 'Samsung S24', regularPrice: 69999,
    category: categoryId, stock: 30, status: 'active', weight: 0.18,
  }, adminToken);
  product2Id = p2.data.data?._id;

  // ═══════════════════════════════════════════════════
  console.log('\n══ SHIPPING TESTS ══\n');

  const sh1 = await request('POST', '/shipping', {
    name: 'Standard Shipping', type: 'standard',
    baseRate: 99, perKgRate: 20, freeAbove: 50000,
    estimatedDays: { min: 5, max: 7 },
  }, adminToken);
  assert(sh1.status === 201, 'Create standard shipping');
  shippingId = sh1.data.data?._id;

  const sh2 = await request('POST', '/shipping', {
    name: 'Express Shipping', type: 'express',
    baseRate: 299, freeAbove: 100000,
    estimatedDays: { min: 2, max: 3 },
  }, adminToken);
  assert(sh2.status === 201, 'Create express shipping');

  const shActive = await request('GET', '/shipping');
  assert(shActive.status === 200, 'Get active shipping methods');
  assert(shActive.data.data?.length === 2, `Has ${shActive.data.data?.length} methods`);

  // ═══════════════════════════════════════════════════
  console.log('\n══ ORDER: Place Order (COD) ══\n');

  // Add to cart first
  await request('POST', '/cart/add', { product: productId, quantity: 2 }, customerToken);
  await request('POST', '/cart/add', { product: product2Id, quantity: 1 }, customerToken);

  const order = await request('POST', '/orders', {
    shippingAddress: {
      fullName: 'Aman Mehta', phone: '+91-9999999999',
      addressLine1: '123 Main St', city: 'Mumbai',
      state: 'Maharashtra', postalCode: '400001', country: 'India',
    },
    paymentMethod: 'cod',
    shippingMethod: 'standard',
    customerNote: 'Please gift wrap',
  }, customerToken);
  assert(order.status === 201, 'Place order returns 201');
  assert(order.data.data?.orderNumber?.startsWith('ORD-'), `Order #: ${order.data.data?.orderNumber}`);
  assert(order.data.data?.items?.length === 2, `Has ${order.data.data?.items?.length} items`);
  assert(order.data.data?.subtotal > 0, `Subtotal: ₹${order.data.data?.subtotal}`);
  assert(order.data.data?.taxAmount > 0, `Tax: ₹${order.data.data?.taxAmount}`);
  assert(order.data.data?.total > 0, `Total: ₹${order.data.data?.total}`);
  assert(order.data.data?.paymentMethod === 'cod', 'Payment method: COD');
  assert(order.data.data?.orderStatus === 'pending', 'Status: pending');
  assert(order.data.data?.customerNote === 'Please gift wrap', 'Customer note saved');
  orderId = order.data.data?._id;
  orderNumber = order.data.data?.orderNumber;

  // Cart should be cleared
  const emptyCart = await request('GET', '/cart', null, customerToken);
  assert(emptyCart.data.data?.items?.length === 0 || !emptyCart.data.data?.items, 'Cart cleared after order');

  // Stock should be decremented
  const stockCheck = await request('GET', `/products/${productId}`);
  assert(stockCheck.data.data?.stock === 48, `Stock decremented: ${stockCheck.data.data?.stock}`);

  // ═══════════════════════════════════════════════════
  console.log('\n══ ORDER: Place Order with Coupon ══\n');

  // Create coupon
  await request('POST', '/coupons', {
    code: 'FLAT1000', type: 'fixed', value: 1000, minOrderAmount: 5000,
  }, adminToken);

  // Add to cart again
  await request('POST', '/cart/add', { product: productId, quantity: 1 }, customerToken);

  const order2 = await request('POST', '/orders', {
    shippingAddress: {
      fullName: 'Aman Mehta', phone: '+91-9999999999',
      addressLine1: '456 Work Blvd', city: 'Delhi',
      state: 'Delhi', postalCode: '110001', country: 'India',
    },
    paymentMethod: 'cod',
    couponCode: 'FLAT1000',
  }, customerToken);
  assert(order2.status === 201, 'Order with coupon placed');
  assert(order2.data.data?.discount === 1000, `Coupon discount: ₹${order2.data.data?.discount}`);
  assert(order2.data.data?.coupon?.code === 'FLAT1000', 'Coupon code saved');

  // ═══════════════════════════════════════════════════
  console.log('\n══ ORDER: Customer View ══\n');

  const myOrders = await request('GET', '/orders/my', null, customerToken);
  assert(myOrders.status === 200, 'Get my orders');
  assert(myOrders.data.data?.data?.length === 2, `Customer has ${myOrders.data.data?.data?.length} orders`);

  const myOrder = await request('GET', `/orders/my/${orderNumber}`, null, customerToken);
  assert(myOrder.status === 200, 'Get my order by number');
  assert(myOrder.data.data?.orderNumber === orderNumber, 'Correct order returned');

  // ═══════════════════════════════════════════════════
  console.log('\n══ ORDER: Admin Status Flow ══\n');

  // Admin: list all orders
  const allOrders = await request('GET', '/orders', null, adminToken);
  assert(allOrders.status === 200, 'Admin: get all orders');

  // Confirm order
  const confirmed = await request('PUT', `/orders/${orderId}/status`, {
    status: 'confirmed', note: 'Payment verified',
  }, adminToken);
  assert(confirmed.status === 200, 'Status → confirmed');

  // Process
  const processing = await request('PUT', `/orders/${orderId}/status`, {
    status: 'processing', note: 'Packing started',
  }, adminToken);
  assert(processing.status === 200, 'Status → processing');

  // Ship
  const shipped = await request('PUT', `/orders/${orderId}/status`, {
    status: 'shipped', note: 'Handed to courier',
    trackingNumber: 'TRACK123456',
  }, adminToken);
  assert(shipped.status === 200, 'Status → shipped');
  assert(shipped.data.data?.trackingNumber === 'TRACK123456', 'Tracking number saved');

  // Deliver (COD auto-marks as paid)
  const delivered = await request('PUT', `/orders/${orderId}/status`, {
    status: 'delivered', note: 'Delivered to customer',
  }, adminToken);
  assert(delivered.status === 200, 'Status → delivered');
  assert(delivered.data.data?.paymentStatus === 'paid', 'COD auto-marked as paid on delivery');

  // Invalid transition (delivered → confirmed)
  const invalid = await request('PUT', `/orders/${orderId}/status`, {
    status: 'confirmed',
  }, adminToken);
  assert(invalid.status === 400, 'Invalid status transition blocked');

  // Status history check
  assert(delivered.data.data?.statusHistory?.length >= 4, `Status history has ${delivered.data.data?.statusHistory?.length} entries`);

  // Add admin note
  const noted = await request('POST', `/orders/${orderId}/notes`, {
    note: 'Customer called about delivery',
  }, adminToken);
  assert(noted.status === 200, 'Admin note added');

  // ═══════════════════════════════════════════════════
  console.log('\n══ ORDER: Cancel ══\n');

  // Place a new order to cancel
  await request('POST', '/cart/add', { product: product2Id, quantity: 1 }, customerToken);
  const cancelOrder = await request('POST', '/orders', {
    shippingAddress: {
      fullName: 'Test', phone: '1234567890',
      addressLine1: 'Addr', city: 'City', state: 'State', postalCode: '12345', country: 'India',
    },
    paymentMethod: 'cod',
  }, customerToken);
  const cancelId = cancelOrder.data.data?._id;

  // Customer cancel
  const cancelled = await request('POST', `/orders/${cancelId}/cancel`, {
    reason: 'Changed my mind',
  }, customerToken);
  assert(cancelled.status === 200, 'Customer cancel order');
  assert(cancelled.data.data?.orderStatus === 'cancelled', 'Status: cancelled');
  assert(cancelled.data.data?.cancelReason === 'Changed my mind', 'Cancel reason saved');

  // Stock restored after cancel
  const stockAfterCancel = await request('GET', `/products/${product2Id}`);
  assert(stockAfterCancel.data.data?.stock === 29, `Stock restored: ${stockAfterCancel.data.data?.stock}`);

  // ═══════════════════════════════════════════════════
  console.log('\n══ PERMISSION TESTS ══\n');

  // Customer cannot access admin order routes
  const custAll = await request('GET', '/orders', null, customerToken);
  assert(custAll.status === 403, 'Customer blocked from admin orders');

  console.log('\n══ ALL ORDER TESTS COMPLETE ══\n');
}

async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5055, async () => {
      console.log('Test server on port 5055');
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
