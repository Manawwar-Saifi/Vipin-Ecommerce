/**
 * End-to-end test for Review, Return, Notification modules.
 * Run: npm run test:postorder
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5056/api/v1';
let server;
let customerToken = '', adminToken = '', customerId = '';
let productId = '', product2Id = '', categoryId = '';
let orderId = '', deliveredOrderId = '';
let reviewId = '', returnId = '', notifId = '';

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

async function setupTestData() {
  // Clean
  for (const m of ['Review', 'Return', 'Notification', 'Order', 'Payment', 'Cart', 'Product', 'Category', 'Shipping']) {
    if (mongoose.models[m]) await mongoose.model(m).deleteMany({});
  }

  const aLogin = await request('POST', '/auth/login', { email: 'admin@budswiser.com', password: 'Admin@123456' });
  adminToken = aLogin.data.data?.accessToken;
  const cLogin = await request('POST', '/auth/login', { email: 'customer@test.com', password: 'NewPass@123' });
  customerToken = cLogin.data.data?.accessToken;
  customerId = cLogin.data.data?.user?._id;

  // Create shipping method
  await request('POST', '/shipping', { name: 'Standard', type: 'standard', baseRate: 99 }, adminToken);

  // Products
  const cat = await request('POST', '/categories', { name: 'Phones' }, adminToken);
  categoryId = cat.data.data?._id;
  const p1 = await request('POST', '/products', {
    name: 'iPhone 16', regularPrice: 79999, salePrice: 74999,
    category: categoryId, stock: 50, status: 'active',
  }, adminToken);
  productId = p1.data.data?._id;
  const p2 = await request('POST', '/products', {
    name: 'Samsung S24', regularPrice: 69999, category: categoryId, stock: 30, status: 'active',
  }, adminToken);
  product2Id = p2.data.data?._id;

  // Place order and deliver it (for review + return tests)
  await request('POST', '/cart/add', { product: productId, quantity: 1 }, customerToken);
  await request('POST', '/cart/add', { product: product2Id, quantity: 1 }, customerToken);
  const order = await request('POST', '/orders', {
    shippingAddress: { fullName: 'Test', phone: '1234567890', addressLine1: 'Addr', city: 'City', state: 'State', postalCode: '12345', country: 'India' },
    paymentMethod: 'cod',
  }, customerToken);
  deliveredOrderId = order.data.data?._id;

  // Fast-track to delivered
  await request('PUT', `/orders/${deliveredOrderId}/status`, { status: 'confirmed' }, adminToken);
  await request('PUT', `/orders/${deliveredOrderId}/status`, { status: 'processing' }, adminToken);
  await request('PUT', `/orders/${deliveredOrderId}/status`, { status: 'shipped' }, adminToken);
  await request('PUT', `/orders/${deliveredOrderId}/status`, { status: 'delivered' }, adminToken);
}

async function runTests() {
  await setupTestData();
  assert(customerToken && adminToken, 'Setup complete');

  // ═════════════════════════════════════════════════
  console.log('\n══ REVIEW TESTS ══\n');

  // Create review (verified purchase — order is delivered)
  const r1 = await request('POST', '/reviews', {
    product: productId, rating: 5, title: 'Amazing phone!', comment: 'Best purchase ever',
  }, customerToken);
  assert(r1.status === 201, 'Create review');
  assert(r1.data.data?.isVerifiedPurchase === true, 'Verified purchase badge');
  assert(r1.data.data?.rating === 5, 'Rating: 5');
  reviewId = r1.data.data?._id;

  // Duplicate review
  const rDup = await request('POST', '/reviews', { product: productId, rating: 3 }, customerToken);
  assert(rDup.status === 409, 'Duplicate review blocked');

  // Review on product not purchased (still allowed, but not verified)
  const r2 = await request('POST', '/reviews', {
    product: product2Id, rating: 4, title: 'Good phone',
  }, customerToken);
  assert(r2.status === 201, 'Review on second product');

  // Get reviews for product (public)
  const reviews = await request('GET', `/reviews/product/${productId}`);
  assert(reviews.status === 200, 'Get product reviews (public)');
  assert(reviews.data.data?.data?.length === 1, 'Has 1 review');

  // Check product rating was updated
  const product = await request('GET', `/products/${productId}`);
  assert(product.data.data?.ratings?.average === 5, `Product rating: ${product.data.data?.ratings?.average}`);
  assert(product.data.data?.ratings?.count === 1, 'Rating count: 1');

  // Update review
  const rUpdated = await request('PUT', `/reviews/${reviewId}`, { rating: 4 }, customerToken);
  assert(rUpdated.status === 200, 'Update review');
  assert(rUpdated.data.data?.rating === 4, 'Rating updated to 4');

  // Check rating recalculated
  const productAfter = await request('GET', `/products/${productId}`);
  assert(productAfter.data.data?.ratings?.average === 4, 'Product rating recalculated to 4');

  // Mark helpful
  const helpful = await request('POST', `/reviews/${reviewId}/helpful`, null, customerToken);
  assert(helpful.status === 200, 'Mark helpful');
  assert(helpful.data.data?.helpfulVotes?.length === 1, 'Has 1 helpful vote');

  // Toggle off
  const unhelpful = await request('POST', `/reviews/${reviewId}/helpful`, null, customerToken);
  assert(unhelpful.data.data?.helpfulVotes?.length === 0, 'Helpful vote toggled off');

  // Report
  const reported = await request('POST', `/reviews/${reviewId}/report`, null, customerToken);
  assert(reported.status === 200, 'Report review');

  // My reviews
  const myReviews = await request('GET', '/reviews/my', null, customerToken);
  assert(myReviews.status === 200, 'Get my reviews');
  assert(myReviews.data.data?.length === 2, 'Has 2 reviews');

  // Admin: moderate (reject)
  const moderated = await request('PUT', `/reviews/${reviewId}/moderate`, { approved: false }, adminToken);
  assert(moderated.status === 200, 'Admin moderate (reject)');
  assert(moderated.data.data?.adminApproved === false, 'Review rejected');

  // Public reviews should now exclude rejected
  const publicReviews = await request('GET', `/reviews/product/${productId}`);
  assert(publicReviews.data.data?.data?.length === 0, 'Rejected review hidden from public');

  // Admin: re-approve
  await request('PUT', `/reviews/${reviewId}/moderate`, { approved: true }, adminToken);

  // ═════════════════════════════════════════════════
  console.log('\n══ RETURN TESTS ══\n');

  // Request return on delivered order
  const ret = await request('POST', '/returns', {
    orderId: deliveredOrderId,
    reason: 'Product has a scratch on the screen',
    items: [{ product: productId, quantity: 1, reason: 'Scratched' }],
  }, customerToken);
  assert(ret.status === 201, 'Request return');
  assert(ret.data.data?.status === 'requested', 'Status: requested');
  returnId = ret.data.data?._id;

  // Duplicate return blocked
  const retDup = await request('POST', '/returns', {
    orderId: deliveredOrderId, reason: 'Another reason',
    items: [{ product: productId, quantity: 1 }],
  }, customerToken);
  assert(retDup.status === 409, 'Duplicate return blocked');

  // My returns
  const myReturns = await request('GET', '/returns/my', null, customerToken);
  assert(myReturns.status === 200, 'Get my returns');
  assert(myReturns.data.data?.length === 1, 'Has 1 return');

  // Admin: approve
  const approved = await request('PUT', `/returns/${returnId}/status`, {
    status: 'approved', note: 'Approved for return', refundAmount: 74999,
  }, adminToken);
  assert(approved.status === 200, 'Admin approve return');
  assert(approved.data.data?.status === 'approved', 'Status: approved');

  // Ship back
  const shippedBack = await request('PUT', `/returns/${returnId}/status`, {
    status: 'shipped_back', note: 'Customer shipped item back',
  }, adminToken);
  assert(shippedBack.status === 200, 'Status → shipped_back');

  // Received
  const received = await request('PUT', `/returns/${returnId}/status`, {
    status: 'received', note: 'Item received at warehouse',
  }, adminToken);
  assert(received.status === 200, 'Status → received');

  // Complete (should restore stock)
  const completed = await request('PUT', `/returns/${returnId}/status`, {
    status: 'completed', note: 'Refund processed',
  }, adminToken);
  assert(completed.status === 200, 'Return completed');

  // Check stock restored
  const stockCheck = await request('GET', `/products/${productId}`);
  assert(stockCheck.data.data?.stock === 50, `Stock restored: ${stockCheck.data.data?.stock}`);

  // Invalid transition
  const badTrans = await request('PUT', `/returns/${returnId}/status`, {
    status: 'requested',
  }, adminToken);
  assert(badTrans.status === 400, 'Invalid return transition blocked');

  // ═════════════════════════════════════════════════
  console.log('\n══ NOTIFICATION TESTS ══\n');

  // Create notification directly (simulating what order/review services would do)
  const Notification = mongoose.model('Notification');
  await Notification.create({
    user: customerId, type: 'order', title: 'Order Delivered',
    message: 'Your order has been delivered!', metadata: { orderId: deliveredOrderId },
  });
  await Notification.create({
    user: customerId, type: 'promo', title: 'Summer Sale!',
    message: '50% off on all electronics',
  });
  await Notification.create({
    user: customerId, type: 'system', title: 'Welcome!',
    message: 'Welcome to BudsWiser',
  });

  // Get notifications
  const notifs = await request('GET', '/notifications', null, customerToken);
  assert(notifs.status === 200, 'Get notifications');
  assert(notifs.data.data?.notifications?.length === 3, `Has 3 notifications`);
  assert(notifs.data.data?.unreadCount === 3, 'All 3 unread');
  notifId = notifs.data.data?.notifications?.[0]?._id;

  // Unread count
  const count = await request('GET', '/notifications/unread-count', null, customerToken);
  assert(count.status === 200, 'Get unread count');
  assert(count.data.data?.count === 3, 'Unread: 3');

  // Mark one as read
  const read = await request('PUT', `/notifications/${notifId}/read`, null, customerToken);
  assert(read.status === 200, 'Mark as read');
  assert(read.data.data?.isRead === true, 'isRead: true');

  // Unread count now 2
  const count2 = await request('GET', '/notifications/unread-count', null, customerToken);
  assert(count2.data.data?.count === 2, 'Unread: 2');

  // Mark all as read
  await request('PUT', '/notifications/read-all', null, customerToken);
  const count3 = await request('GET', '/notifications/unread-count', null, customerToken);
  assert(count3.data.data?.count === 0, 'All read: 0 unread');

  // Delete notification
  const deleted = await request('DELETE', `/notifications/${notifId}`, null, customerToken);
  assert(deleted.status === 200, 'Delete notification');

  const notifs2 = await request('GET', '/notifications', null, customerToken);
  assert(notifs2.data.data?.notifications?.length === 2, '2 remaining');

  console.log('\n══ ALL POST-ORDER TESTS COMPLETE ══\n');
}

async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5056, async () => {
      console.log('Test server on port 5056');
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
