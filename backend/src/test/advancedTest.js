/**
 * End-to-end test for Vendor, ActivityLog, Analytics modules.
 * Run: npm run test:advanced
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://localhost:5058/api/v1';
let server, adminToken = '', customerToken = '', customerId = '';
let productId = '', categoryId = '', vendorId = '';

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
  // Clean
  for (const m of ['Vendor', 'ActivityLog', 'AnalyticsSnapshot', 'Order', 'Cart', 'Product', 'Category', 'Shipping', 'Payment']) {
    if (mongoose.models[m]) await mongoose.model(m).deleteMany({});
  }

  // Reset test user role to customer
  const User = mongoose.model('User');
  await User.updateMany({ email: 'customer@test.com' }, { role: 'customer' });

  const aLogin = await request('POST', '/auth/login', { email: 'admin@budswiser.com', password: 'Admin@123456' });
  adminToken = aLogin.data.data?.accessToken;
  const cLogin = await request('POST', '/auth/login', { email: 'customer@test.com', password: 'NewPass@123' });
  customerToken = cLogin.data.data?.accessToken;
  customerId = cLogin.data.data?.user?._id;
  assert(adminToken && customerToken, 'Logins successful');

  // Setup products + order for analytics
  await request('POST', '/shipping', { name: 'Standard', type: 'standard', baseRate: 99 }, adminToken);
  const cat = await request('POST', '/categories', { name: 'Phones' }, adminToken);
  categoryId = cat.data.data?._id;
  const p1 = await request('POST', '/products', { name: 'iPhone', regularPrice: 79999, salePrice: 74999, category: categoryId, stock: 50, status: 'active' }, adminToken);
  productId = p1.data.data?._id;

  // Place an order (creates data for analytics)
  await request('POST', '/cart/add', { product: productId, quantity: 2 }, customerToken);
  const order = await request('POST', '/orders', {
    shippingAddress: { fullName: 'Test User', phone: '12345678', addressLine1: '123 Street', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001', country: 'India' },
    paymentMethod: 'cod',
  }, customerToken);
  const orderId = order.data.data?._id;

  // Deliver + pay (so analytics picks it up)
  assert(orderId, `Order created: ${orderId}`);
  const s1 = await request('PUT', `/orders/${orderId}/status`, { status: 'confirmed' }, adminToken);
  const s2 = await request('PUT', `/orders/${orderId}/status`, { status: 'processing' }, adminToken);
  const s3 = await request('PUT', `/orders/${orderId}/status`, { status: 'shipped' }, adminToken);
  const s4 = await request('PUT', `/orders/${orderId}/status`, { status: 'delivered' }, adminToken);
  assert(s4.data.data?.paymentStatus === 'paid', `Order delivered & paid: ${s4.data.data?.paymentStatus}`);

  // ═════════════════════════════════════════════════
  console.log('\n══ VENDOR TESTS ══\n');

  // Customer applies as vendor
  const apply = await request('POST', '/vendors/apply', {
    storeName: 'Nova Electronics', description: 'Best electronics store',
    bankDetails: { accountHolder: 'Aman Mehta', bankName: 'SBI' },
  }, customerToken);
  assert(apply.status === 201, 'Apply as vendor');
  assert(apply.data.data?.storeSlug === 'nova-electronics', `Slug: ${apply.data.data?.storeSlug}`);
  assert(apply.data.data?.status === 'pending', 'Status: pending');
  vendorId = apply.data.data?._id;

  // Duplicate application
  const dup = await request('POST', '/vendors/apply', { storeName: 'Another Store' }, customerToken);
  assert(dup.status === 409, 'Duplicate application blocked');

  // Vendor profile (own)
  const myProfile = await request('GET', '/vendors/me', null, customerToken);
  assert(myProfile.status === 200, 'Get vendor profile');

  // Public: store not visible until approved
  const pubStore = await request('GET', '/vendors/store/nova-electronics');
  assert(pubStore.status === 404, 'Pending store not visible to public');

  // Admin: list vendors
  const vendorList = await request('GET', '/vendors', null, adminToken);
  assert(vendorList.status === 200, 'Admin list vendors');
  assert(vendorList.data.data?.data?.length >= 1, 'Has vendors');

  // Admin: approve vendor
  const approved = await request('PUT', `/vendors/${vendorId}`, { status: 'approved', commissionPercentage: 15 }, adminToken);
  assert(approved.status === 200, 'Admin approve vendor');
  assert(approved.data.data?.status === 'approved', 'Status: approved');
  assert(approved.data.data?.commissionPercentage === 15, 'Commission: 15%');

  // Check user role changed to vendor
  const userAfter = await request('GET', '/auth/me', null, customerToken);
  // Need to re-login to get updated token
  const vLogin = await request('POST', '/auth/login', { email: 'customer@test.com', password: 'NewPass@123' });
  assert(vLogin.data.data?.user?.role === 'vendor', 'User role changed to vendor');

  // Public: store now visible
  const pubStoreAfter = await request('GET', '/vendors/store/nova-electronics');
  assert(pubStoreAfter.status === 200, 'Approved store visible to public');

  // Admin: suspend
  const suspended = await request('PUT', `/vendors/${vendorId}`, { status: 'suspended' }, adminToken);
  assert(suspended.data.data?.status === 'suspended', 'Vendor suspended');

  // ═════════════════════════════════════════════════
  console.log('\n══ ACTIVITY LOG TESTS ══\n');

  // Create some logs directly
  const ActivityLog = mongoose.model('ActivityLog');
  await ActivityLog.create([
    { user: customerId, action: 'create', entity: 'order', entityId: orderId, description: 'Order placed' },
    { user: customerId, action: 'create', entity: 'review', description: 'Review submitted' },
    { user: customerId, action: 'login', entity: 'auth', description: 'User logged in', ip: '127.0.0.1' },
  ]);

  // Admin: get logs
  const logs = await request('GET', '/activity-log', null, adminToken);
  assert(logs.status === 200, 'Get activity logs');
  assert(logs.data.data?.data?.length >= 3, `Has ${logs.data.data?.data?.length} logs`);

  // Filter by entity
  const orderLogs = await request('GET', '/activity-log?entity=order', null, adminToken);
  assert(orderLogs.status === 200, 'Filter by entity');

  // Customer blocked
  const custLogs = await request('GET', '/activity-log', null, customerToken);
  assert(custLogs.status === 403, 'Customer blocked from activity logs');

  // ═════════════════════════════════════════════════
  console.log('\n══ ANALYTICS TESTS ══\n');

  // Verify order exists and is paid (debug)
  const Order = mongoose.model('Order');
  const paidOrders = await Order.find({ paymentStatus: 'paid' }).lean();
  assert(paidOrders.length >= 1, `DB has ${paidOrders.length} paid order(s) — total: ₹${paidOrders[0]?.total}`);

  // Overview
  const overview = await request('GET', '/analytics/overview', null, adminToken);
  assert(overview.status === 200, 'Get overview');
  assert(overview.data.data?.totalRevenue > 0, `Revenue: ₹${overview.data.data?.totalRevenue}`);
  assert(overview.data.data?.totalOrders >= 1, `Orders: ${overview.data.data?.totalOrders}`);
  assert(overview.data.data?.totalProducts >= 1, `Products: ${overview.data.data?.totalProducts}`);

  // Sales over time
  const sales = await request('GET', '/analytics/sales?period=daily', null, adminToken);
  assert(sales.status === 200, 'Get sales over time');
  assert(sales.data.data?.length >= 1, 'Has sales data');

  // Order status breakdown
  const orderStatus = await request('GET', '/analytics/orders', null, adminToken);
  assert(orderStatus.status === 200, 'Get order status breakdown');
  assert(orderStatus.data.data?.length >= 1, 'Has status data');

  // Top products
  const topProds = await request('GET', '/analytics/top-products?limit=5', null, adminToken);
  assert(topProds.status === 200, 'Get top products');
  assert(topProds.data.data?.length >= 1, `Top product: ${topProds.data.data?.[0]?.name}`);

  // Top categories
  const topCats = await request('GET', '/analytics/top-categories', null, adminToken);
  assert(topCats.status === 200, 'Get top categories');

  // Customer growth
  const growth = await request('GET', '/analytics/customers?period=monthly', null, adminToken);
  assert(growth.status === 200, 'Get customer growth');

  // Revenue by payment method
  const revByPay = await request('GET', '/analytics/revenue-by-payment', null, adminToken);
  assert(revByPay.status === 200, 'Revenue by payment method');
  assert(revByPay.data.data?.length >= 1, `Has data: ${revByPay.data.data?.[0]?._id}`);

  // Customer blocked from analytics
  const custAnalytics = await request('GET', '/analytics/overview', null, customerToken);
  assert(custAnalytics.status === 403, 'Customer blocked from analytics');

  console.log('\n══ ALL ADVANCED TESTS COMPLETE ══\n');
  console.log('═══════════════════════════════════════════');
  console.log('  ALL 8 BATCHES COMPLETE — BACKEND DONE!');
  console.log('═══════════════════════════════════════════\n');
}

async function main() {
  try {
    await mongoose.connect(testMongoUri);
    server = app.listen(5058, async () => {
      console.log('Test server on port 5058');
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
