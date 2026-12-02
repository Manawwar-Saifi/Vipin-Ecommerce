import { Router } from 'express';

const router = Router();

/**
 * Centralized route registry.
 *
 * Every module's routes are imported and mounted here.
 * app.js just does: app.use('/api/v1', routes);
 *
 * This keeps app.js clean and gives one place to see all API routes.
 *
 * Routes are commented out until their modules are implemented.
 * Uncomment as you build each module.
 */

// ── Auth & Users ────────────────────────────────────────────────────
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/user/user.routes.js';
import uploadRoutes from './modules/upload/upload.routes.js';
import integrationRoutes from './modules/integrations/integration.routes.js';
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/uploads', uploadRoutes);
router.use('/integrations', integrationRoutes);

// ── Products & Catalog ──────────────────────────────────────────────
import productRoutes from './modules/product/product.routes.js';
import categoryRoutes from './modules/category/category.routes.js';
import brandRoutes from './modules/brand/brand.routes.js';
import tagRoutes from './modules/tag/tag.routes.js';
import collectionRoutes from './modules/collection/collection.routes.js';
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/brands', brandRoutes);
router.use('/tags', tagRoutes);
router.use('/collections', collectionRoutes);

// ── Shopping ────────────────────────────────────────────────────────
import cartRoutes from './modules/cart/cart.routes.js';
import wishlistRoutes from './modules/wishlist/wishlist.routes.js';
router.use('/cart', cartRoutes);
router.use('/wishlist', wishlistRoutes);

// ── Orders & Payments ───────────────────────────────────────────────
import orderRoutes from './modules/order/order.routes.js';
import paymentRoutes from './modules/payment/payment.routes.js';
import couponRoutes from './modules/coupon/coupon.routes.js';
import shippingRoutes from './modules/shipping/shipping.routes.js';
import taxRoutes from './modules/tax/tax.routes.js';
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/coupons', couponRoutes);
router.use('/shipping', shippingRoutes);
router.use('/tax', taxRoutes);

// ── Reviews ─────────────────────────────────────────────────────────
import reviewRoutes from './modules/review/review.routes.js';
router.use('/reviews', reviewRoutes);

// ── Analytics & Admin ───────────────────────────────────────────────
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import activityLogRoutes from './modules/activityLog/activityLog.routes.js';
import reportRoutes from './modules/reports/report.routes.js';
router.use('/analytics', analyticsRoutes);
router.use('/activity-log', activityLogRoutes);
router.use('/reports', reportRoutes);

// ── Extras ──────────────────────────────────────────────────────────
import notificationRoutes from './modules/notification/notification.routes.js';
import returnRoutes from './modules/return/return.routes.js';
import bannerRoutes from './modules/banner/banner.routes.js';
import vendorRoutes from './modules/vendor/vendor.routes.js';
import pageRoutes from './modules/page/page.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
router.use('/notifications', notificationRoutes);
router.use('/returns', returnRoutes);
router.use('/banners', bannerRoutes);
router.use('/vendors', vendorRoutes);
router.use('/pages', pageRoutes);
router.use('/settings', settingsRoutes);

// ── Health check ────────────────────────────────────────────────────
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
