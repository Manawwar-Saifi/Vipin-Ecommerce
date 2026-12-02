/**
 * Full integration test — simulates the complete frontend → backend flow.
 * Tests every API endpoint the frontend calls.
 * Run: npm run test:integration
 */

import mongoose from 'mongoose';
import env from '../config/env.js';
import testMongoUri from './testDb.js';
import app from '../../app.js';

const BASE = 'http://127.0.0.1:5070/api/v1';
let server;
let adminToken = '', customerToken = '', customerId = '';
let categoryId = '', brandId = '', productId = '', productSlug = '';
let cartItemId = '', orderId = '', orderNumber = '';
let couponId = '', bannerId = '', pageId = '', collectionId = '';
let reviewId = '', returnId = '';

const csrfOf = (t) => {
  try { return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()).csrf || ''; } catch { return ''; }
};

async function req(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (token) headers['X-CSRF-Token'] = csrfOf(token); // CSRF claim echoed back
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();
  return { status: res.status, data };
}

let pass = 0, fail = 0;
function assert(condition, name) {
  if (condition) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}`); process.exitCode = 1; }
}

async function run() {
  // ════════════════════════════════════════════════════════════
  // CLEAN
  // ════════════════════════════════════════════════════════════
  for (const m of ['Order', 'Payment', 'Review', 'Return', 'Cart', 'Wishlist', 'Notification',
    'Coupon', 'Product', 'Category', 'Brand', 'Tag', 'Shipping', 'Banner', 'Page',
    'Collection', 'Vendor', 'ActivityLog', 'Settings', 'AnalyticsSnapshot']) {
    if (mongoose.models[m]) await mongoose.model(m).deleteMany({});
  }
  const User = mongoose.model('User');
  await User.deleteMany({ email: { $in: ['customer@test.com', 'editor@test.com'] } });
  await User.updateMany({ email: 'customer@test.com' }, { role: 'customer' });

  console.log('\n════════════════════════════════════════');
  console.log('  FULL INTEGRATION TEST');
  console.log('════════════════════════════════════════\n');

  // ════════════════════════════════════════════════════════════
  console.log('── AUTH ──');
  // ════════════════════════════════════════════════════════════

  // Register customer
  const reg = await req('POST', '/auth/register', { firstName: 'Test', lastName: 'Customer', email: 'customer@test.com', password: 'Test@1234' });
  assert(reg.status === 201, 'Register customer');
  customerToken = reg.data.data?.accessToken;
  customerId = reg.data.data?.user?._id;

  // Login admin
  const aLogin = await req('POST', '/auth/login', { email: 'admin@budswiser.com', password: 'Admin@123456' });
  assert(aLogin.status === 200, 'Admin login');
  adminToken = aLogin.data.data?.accessToken;

  // Get me
  const me = await req('GET', '/auth/me', null, customerToken);
  assert(me.status === 200 && me.data.data?.email === 'customer@test.com', 'Get me');

  // Health
  const health = await req('GET', '/health');
  assert(health.status === 200, 'Health check');

  // ════════════════════════════════════════════════════════════
  console.log('\n── CATALOG (Categories, Brands, Tags) ──');
  // ════════════════════════════════════════════════════════════

  const cat = await req('POST', '/categories', { name: 'Electronics', description: 'Gadgets' }, adminToken);
  assert(cat.status === 201, 'Create category');
  categoryId = cat.data.data?._id;

  const subCat = await req('POST', '/categories', { name: 'Smartphones', parent: categoryId }, adminToken);
  assert(subCat.status === 201, 'Create subcategory');

  const tree = await req('GET', '/categories/tree');
  assert(tree.status === 200 && tree.data.data?.length >= 1, 'Get category tree');

  const br = await req('POST', '/brands', { name: 'Apple' }, adminToken);
  assert(br.status === 201, 'Create brand');
  brandId = br.data.data?._id;

  const tag = await req('POST', '/tags', { name: 'Flagship' }, adminToken);
  assert(tag.status === 201, 'Create tag');

  // ════════════════════════════════════════════════════════════
  console.log('\n── PRODUCTS ──');
  // ════════════════════════════════════════════════════════════

  const p1 = await req('POST', '/products', {
    name: 'iPhone 16 Pro', regularPrice: 129900, salePrice: 119900,
    category: categoryId, brand: brandId, tags: ['flagship'], sku: 'IP16P',
    stock: 50, status: 'active', description: '<p>The best iPhone</p>',
    shortDescription: 'Pro-level performance',
  }, adminToken);
  assert(p1.status === 201, 'Create product');
  productId = p1.data.data?._id;
  productSlug = p1.data.data?.slug;

  const p2 = await req('POST', '/products', {
    name: 'Samsung Galaxy S24', regularPrice: 79999, salePrice: 69999,
    category: categoryId, brand: brandId, stock: 30, status: 'active',
  }, adminToken);
  assert(p2.status === 201, 'Create second product');

  // Add variant
  const v1 = await req('POST', `/products/${productId}/variants`, {
    attributes: [{ key: 'Storage', value: '256GB' }],
    regularPrice: 129900, salePrice: 119900, sku: 'IP16P-256', stock: 20,
  }, adminToken);
  assert(v1.status === 201, 'Add variant');

  // Public: list, slug, featured, deals, search
  const list = await req('GET', '/products?page=1&limit=10');
  assert(list.status === 200 && list.data.data?.data?.length === 2, 'List products (public)');

  const bySlug = await req('GET', `/products/slug/${productSlug}`);
  assert(bySlug.status === 200 && bySlug.data.data?.name === 'iPhone 16 Pro', 'Get by slug');

  const search = await req('GET', '/products?search=samsung');
  assert(search.status === 200 && search.data.data?.data?.length >= 1, 'Search products');

  const deals = await req('GET', '/products/deals');
  assert(deals.status === 200, 'Get deals');

  const related = await req('GET', `/products/${productId}/related`);
  assert(related.status === 200, 'Get related products');

  // Admin: all (includes draft)
  const adminAll = await req('GET', '/products/admin/all', null, adminToken);
  assert(adminAll.status === 200, 'Admin get all products');

  // ════════════════════════════════════════════════════════════
  console.log('\n── SHOPPING (Cart, Wishlist, Coupon) ──');
  // ════════════════════════════════════════════════════════════

  // Cart
  const addCart = await req('POST', '/cart/add', { product: productId, quantity: 2 }, customerToken);
  assert(addCart.status === 200, 'Add to cart');
  cartItemId = addCart.data.data?.items?.[0]?._id;

  await req('POST', '/cart/add', { product: p2.data.data?._id, quantity: 1 }, customerToken);
  const cart = await req('GET', '/cart', null, customerToken);
  assert(cart.status === 200 && cart.data.data?.items?.length === 2, 'Get cart (2 items)');

  const updateQty = await req('PUT', `/cart/items/${cartItemId}`, { quantity: 3 }, customerToken);
  assert(updateQty.status === 200, 'Update cart quantity');

  // Wishlist
  const addWish = await req('POST', '/wishlist/add', { product: productId }, customerToken);
  assert(addWish.status === 200, 'Add to wishlist');

  const wishlist = await req('GET', '/wishlist', null, customerToken);
  assert(wishlist.status === 200 && wishlist.data.data?.products?.length === 1, 'Get wishlist');

  // Coupon
  const coupon = await req('POST', '/coupons', {
    code: 'SAVE10', type: 'percentage', value: 10, minOrderAmount: 5000, maxDiscountAmount: 15000,
  }, adminToken);
  assert(coupon.status === 201, 'Create coupon');
  couponId = coupon.data.data?._id;

  const validateCoupon = await req('POST', '/coupons/validate', { code: 'SAVE10' }, customerToken);
  assert(validateCoupon.status === 200 && validateCoupon.data.data?.discountAmount > 0, 'Validate coupon');

  // ════════════════════════════════════════════════════════════
  console.log('\n── ORDER + PAYMENT ──');
  // ════════════════════════════════════════════════════════════

  // Shipping setup
  await req('POST', '/shipping', { name: 'Standard', type: 'standard', baseRate: 99, estimatedDays: { min: 5, max: 7 } }, adminToken);
  const shippingMethods = await req('GET', '/shipping');
  assert(shippingMethods.status === 200 && shippingMethods.data.data?.length >= 1, 'Get shipping methods');

  // Add address for checkout
  await req('POST', '/users/me/addresses', {
    fullName: 'Test Customer', phone: '+91-9876543210',
    addressLine1: '123 Test Street', city: 'Mumbai',
    state: 'Maharashtra', postalCode: '400001', country: 'India',
  }, customerToken);

  // Place order
  const order = await req('POST', '/orders', {
    shippingAddress: {
      fullName: 'Test Customer', phone: '+91-9876543210',
      addressLine1: '123 Test Street', city: 'Mumbai',
      state: 'Maharashtra', postalCode: '400001', country: 'India',
    },
    paymentMethod: 'cod', shippingMethod: 'standard', couponCode: 'SAVE10',
  }, customerToken);
  assert(order.status === 201, 'Place order');
  assert(order.data.data?.discount > 0, 'Coupon discount applied');
  orderId = order.data.data?._id;
  orderNumber = order.data.data?.orderNumber;

  // Cart cleared after order
  const emptyCart = await req('GET', '/cart', null, customerToken);
  assert(emptyCart.data.data?.items?.length === 0 || !emptyCart.data.data?.items, 'Cart cleared after order');

  // My orders
  const myOrders = await req('GET', '/orders/my', null, customerToken);
  assert(myOrders.status === 200 && myOrders.data.data?.data?.length >= 1, 'Get my orders');

  // My order by number
  const myOrder = await req('GET', `/orders/my/${orderNumber}`, null, customerToken);
  assert(myOrder.status === 200 && myOrder.data.data?.orderNumber === orderNumber, 'Get order by number');

  // Admin: list orders
  const adminOrders = await req('GET', '/orders', null, adminToken);
  assert(adminOrders.status === 200, 'Admin list orders');

  // Admin: status flow
  await req('PUT', `/orders/${orderId}/status`, { status: 'confirmed', note: 'Verified' }, adminToken);
  await req('PUT', `/orders/${orderId}/status`, { status: 'processing' }, adminToken);
  await req('PUT', `/orders/${orderId}/status`, { status: 'shipped', trackingNumber: 'TRACK123' }, adminToken);
  const delivered = await req('PUT', `/orders/${orderId}/status`, { status: 'delivered' }, adminToken);
  assert(delivered.status === 200 && delivered.data.data?.paymentStatus === 'paid', 'Order delivered + COD paid');

  // ════════════════════════════════════════════════════════════
  console.log('\n── REVIEWS ──');
  // ════════════════════════════════════════════════════════════

  const review = await req('POST', '/reviews', {
    product: productId, rating: 5, title: 'Amazing!', comment: 'Best phone ever',
  }, customerToken);
  assert(review.status === 201 && review.data.data?.isVerifiedPurchase === true, 'Create review (verified)');
  reviewId = review.data.data?._id;

  const reviews = await req('GET', `/reviews/product/${productId}`);
  assert(reviews.status === 200 && reviews.data.data?.data?.length === 1, 'Get product reviews');

  // Check product rating updated
  const pAfterReview = await req('GET', `/products/${productId}`);
  assert(pAfterReview.data.data?.ratings?.average === 5, 'Product rating updated');

  const helpful = await req('POST', `/reviews/${reviewId}/helpful`, null, customerToken);
  assert(helpful.status === 200, 'Mark helpful');

  // ════════════════════════════════════════════════════════════
  console.log('\n── RETURNS ──');
  // ════════════════════════════════════════════════════════════

  const ret = await req('POST', '/returns', {
    orderId, reason: 'Defective screen',
    items: [{ product: productId, quantity: 1 }],
  }, customerToken);
  assert(ret.status === 201, 'Request return');
  returnId = ret.data.data?._id;

  const myReturns = await req('GET', '/returns/my', null, customerToken);
  assert(myReturns.status === 200, 'Get my returns');

  await req('PUT', `/returns/${returnId}/status`, { status: 'approved', refundAmount: 119900 }, adminToken);
  await req('PUT', `/returns/${returnId}/status`, { status: 'shipped_back' }, adminToken);
  await req('PUT', `/returns/${returnId}/status`, { status: 'received' }, adminToken);
  const completed = await req('PUT', `/returns/${returnId}/status`, { status: 'completed' }, adminToken);
  assert(completed.status === 200, 'Return completed');

  // ════════════════════════════════════════════════════════════
  console.log('\n── NOTIFICATIONS ──');
  // ════════════════════════════════════════════════════════════

  // Create test notification
  const Notification = mongoose.model('Notification');
  await Notification.create({ user: customerId, type: 'order', title: 'Order Delivered', message: 'Your order was delivered' });

  const notifs = await req('GET', '/notifications', null, customerToken);
  assert(notifs.status === 200 && notifs.data.data?.notifications?.length >= 1, 'Get notifications');

  const unread = await req('GET', '/notifications/unread-count', null, customerToken);
  assert(unread.status === 200 && unread.data.data?.count >= 1, 'Unread count');

  // ════════════════════════════════════════════════════════════
  console.log('\n── CMS (Banners, Pages, Collections) ──');
  // ════════════════════════════════════════════════════════════

  const banner = await req('POST', '/banners', { title: 'Summer Sale', position: 'hero' }, adminToken);
  assert(banner.status === 201, 'Create banner');
  bannerId = banner.data.data?._id;

  const banners = await req('GET', '/banners');
  assert(banners.status === 200, 'Get active banners (public)');

  const page = await req('POST', '/pages', { title: 'About Us', content: '<h1>About</h1>', isPublished: true }, adminToken);
  assert(page.status === 201, 'Create page');
  pageId = page.data.data?._id;

  const pageBySlug = await req('GET', '/pages/slug/about-us');
  assert(pageBySlug.status === 200, 'Get page by slug');

  const col = await req('POST', '/collections', { name: 'Flagship Phones', type: 'manual' }, adminToken);
  assert(col.status === 201, 'Create collection');
  collectionId = col.data.data?._id;

  await req('POST', `/collections/${collectionId}/products`, { product: productId }, adminToken);
  const colFull = await req('GET', `/collections/${collectionId}`, null, adminToken);
  assert(colFull.data.data?.products?.length === 1, 'Collection has product');

  // ════════════════════════════════════════════════════════════
  console.log('\n── SETTINGS ──');
  // ════════════════════════════════════════════════════════════

  const settings = await req('GET', '/settings');
  assert(settings.status === 200, 'Get settings (public)');

  const updateSettings = await req('PUT', '/settings', { storeName: 'Nova Commerce', currency: 'INR' }, adminToken);
  assert(updateSettings.status === 200 && updateSettings.data.data?.storeName === 'Nova Commerce', 'Update settings');

  // ════════════════════════════════════════════════════════════
  console.log('\n── ANALYTICS ──');
  // ════════════════════════════════════════════════════════════

  const overview = await req('GET', '/analytics/overview', null, adminToken);
  assert(overview.status === 200 && overview.data.data?.totalOrders >= 1, 'Analytics overview');

  const sales = await req('GET', '/analytics/sales?period=daily', null, adminToken);
  assert(sales.status === 200, 'Analytics sales');

  const topProducts = await req('GET', '/analytics/top-products', null, adminToken);
  assert(topProducts.status === 200, 'Analytics top products');

  // ════════════════════════════════════════════════════════════
  console.log('\n── STAFF MANAGEMENT ──');
  // ════════════════════════════════════════════════════════════

  const staff = await req('POST', '/users/staff', {
    firstName: 'Editor', lastName: 'User', email: 'editor@test.com',
    password: 'Editor@Pass1234', role: 'editor',
    permissions: ['product:view', 'product:create', 'product:edit'],
  }, adminToken);
  assert(staff.status === 201 && staff.data.data?.role === 'editor', 'Create staff');

  const staffList = await req('GET', '/users/staff', null, adminToken);
  assert(staffList.status === 200, 'List staff');

  const customers = await req('GET', '/users/customers', null, adminToken);
  assert(customers.status === 200, 'List customers');

  // ════════════════════════════════════════════════════════════
  console.log('\n── VENDOR ──');
  // ════════════════════════════════════════════════════════════

  // Reset customer role
  await User.updateOne({ email: 'customer@test.com' }, { role: 'customer' });
  const cLogin2 = await req('POST', '/auth/login', { email: 'customer@test.com', password: 'Test@1234' });
  customerToken = cLogin2.data.data?.accessToken;

  const vendorApply = await req('POST', '/vendors/apply', { storeName: 'Test Electronics' }, customerToken);
  assert(vendorApply.status === 201, 'Apply as vendor');

  const vendors = await req('GET', '/vendors', null, adminToken);
  assert(vendors.status === 200, 'Admin list vendors');

  // ════════════════════════════════════════════════════════════
  console.log('\n── ACTIVITY LOG ──');
  // ════════════════════════════════════════════════════════════

  const ActivityLog = mongoose.model('ActivityLog');
  await ActivityLog.create({ user: customerId, action: 'login', entity: 'auth', description: 'Test log' });

  const logs = await req('GET', '/activity-log', null, adminToken);
  assert(logs.status === 200, 'Get activity logs');

  // ════════════════════════════════════════════════════════════
  console.log('\n── PERMISSION CHECKS ──');
  // ════════════════════════════════════════════════════════════

  const custAnalytics = await req('GET', '/analytics/overview', null, customerToken);
  assert(custAnalytics.status === 403, 'Customer blocked from analytics');

  const custStaff = await req('GET', '/users/staff', null, customerToken);
  assert(custStaff.status === 403, 'Customer blocked from staff list');

  const noAuthCart = await req('GET', '/cart');
  assert(noAuthCart.status === 401, 'No auth blocked from cart');

  // ════════════════════════════════════════════════════════════
  console.log('\n════════════════════════════════════════');
  console.log(`  RESULTS: ${pass} passed, ${fail} failed`);
  console.log('════════════════════════════════════════\n');
}

async function main() {
  await mongoose.connect(testMongoUri);
  server = app.listen(5070, '127.0.0.1', async () => {
    console.log('Integration test server on 127.0.0.1:5070');
    try {
      await run();
    } catch (err) {
      console.error('Test error:', err.message);
      process.exitCode = 1;
    }
    server.close();
    await mongoose.disconnect();
    process.exit(process.exitCode || 0);
  });
}

main().catch((err) => { console.error('Fatal:', err); process.exit(1); });
