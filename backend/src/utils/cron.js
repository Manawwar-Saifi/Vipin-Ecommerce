import cron from 'node-cron';
import Cart from '../modules/cart/cart.model.js';
import Product from '../modules/product/product.model.js';
import Coupon from '../modules/coupon/coupon.model.js';
import User from '../modules/auth/auth.model.js';
import Order from '../modules/order/order.model.js';
import { cancelOrder } from '../modules/order/order.service.js';
import { sendAbandonedCartEmail } from './email.js';
import { STOCK } from '../constants/index.js';

/**
 * Scheduled background jobs (node-cron).
 *
 * All jobs are non-throwing — errors are logged but never crash the scheduler.
 * Jobs are started from server.js after the DB has connected, and guarded by
 * env.disableCron / NODE_ENV so tests and local dev can opt out.
 */

const tasks = [];

// ── Job 1: Abandoned cart reminder ──────────────────────────────────
// Runs every 30 minutes. Finds carts where lastActivityAt > 24h ago,
// items is non-empty, and no reminder has been sent yet. Sends one email
// and stamps reminderSentAt so we never nag twice.
async function runAbandonedCartJob() {
  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const carts = await Cart.find({
      lastActivityAt: { $lt: cutoff },
      'items.0': { $exists: true },
      $or: [{ reminderSentAt: null }, { reminderSentAt: { $exists: false } }],
    })
      .populate('items.product', 'name images slug')
      .lean(false);

    if (carts.length === 0) return;
    // eslint-disable-next-line no-console
    console.log(`[cron] abandoned-cart: ${carts.length} cart(s) to remind`);

    for (const cart of carts) {
      try {
        const user = await User.findById(cart.user);
        if (!user?.email) continue;

        const result = await sendAbandonedCartEmail(cart, user);
        if (result.ok) {
          cart.abandoned = true;
          cart.reminderSentAt = new Date();
          await cart.save();
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error(`[cron] abandoned-cart failed for cart ${cart._id}:`, err.message);
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[cron] abandoned-cart job error:', err.message);
  }
}

// ── Job 2: Low stock alert ──────────────────────────────────────────
// Runs daily at 9 AM. Logs products with stock below their threshold
// (or STOCK.LOW_THRESHOLD constant) so admins can see them. Future: email
// the super admin a summary.
async function runLowStockJob() {
  try {
    const products = await Product.find({
      trackInventory: true,
      status: 'active',
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }).select('name sku stock lowStockThreshold').lean();

    if (products.length === 0) return;
    // eslint-disable-next-line no-console
    console.log(`[cron] low-stock: ${products.length} product(s) at or below threshold`);
    // Future: sendAdminSummaryEmail(products)
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[cron] low-stock job error:', err.message);
  }
}

// ── Job 3: Expired coupon cleanup ───────────────────────────────────
// Runs daily at 2 AM. Deactivates coupons whose expiry has passed so
// they're no longer usable even if the frontend accidentally shows them.
async function runCouponExpiryJob() {
  try {
    const now = new Date();
    const result = await Coupon.updateMany(
      {
        expiresAt: { $lt: now },
        isActive: true,
      },
      { $set: { isActive: false } }
    );
    if (result.modifiedCount > 0) {
      // eslint-disable-next-line no-console
      console.log(`[cron] coupon-expiry: deactivated ${result.modifiedCount} expired coupon(s)`);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[cron] coupon-expiry job error:', err.message);
  }
}

// ── Job 4: Expire unpaid orders ─────────────────────────────────────
// Runs every 15 minutes. Online-payment orders that were never paid (and COD
// orders whose required advance was never paid) hold reserved stock. After
// UNPAID_ORDER_EXPIRY_MINUTES (default 120) they are cancelled by the system,
// which releases their stock and coupon use.
async function runUnpaidOrderExpiryJob() {
  try {
    const minutes = Number(process.env.UNPAID_ORDER_EXPIRY_MINUTES) || 120;
    const cutoff = new Date(Date.now() - minutes * 60 * 1000);

    const orders = await Order.find({
      orderStatus: 'pending',
      createdAt: { $lt: cutoff },
      $or: [
        { paymentMethod: { $ne: 'cod' }, paymentStatus: 'pending' },
        { paymentMethod: 'cod', 'codAdvance.amount': { $gt: 0 }, 'codAdvance.paid': false },
      ],
    }).select('_id orderNumber');

    if (orders.length === 0) return;
    // eslint-disable-next-line no-console
    console.log(`[cron] unpaid-order-expiry: cancelling ${orders.length} unpaid order(s)`);

    for (const o of orders) {
      try {
        await cancelOrder(o._id, `Payment not completed within ${minutes} minutes`, 'system', null);
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error(`[cron] unpaid-order-expiry failed for ${o.orderNumber}:`, err.message);
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[cron] unpaid-order-expiry job error:', err.message);
  }
}

/**
 * Register all jobs and start the scheduler. Call from server.js AFTER
 * mongoose.connect so the jobs can safely query the DB on first tick.
 */
export function startCronJobs() {
  // Abandoned cart — every 30 minutes
  tasks.push(
    cron.schedule('*/30 * * * *', runAbandonedCartJob, { scheduled: true, timezone: 'Asia/Kolkata' })
  );
  // Low stock — daily at 9:00 AM
  tasks.push(
    cron.schedule('0 9 * * *', runLowStockJob, { scheduled: true, timezone: 'Asia/Kolkata' })
  );
  // Coupon expiry — daily at 2:00 AM
  tasks.push(
    cron.schedule('0 2 * * *', runCouponExpiryJob, { scheduled: true, timezone: 'Asia/Kolkata' })
  );
  // Unpaid order expiry — every 15 minutes
  tasks.push(
    cron.schedule('*/15 * * * *', runUnpaidOrderExpiryJob, { scheduled: true, timezone: 'Asia/Kolkata' })
  );

  // eslint-disable-next-line no-console
  console.log(`[cron] started ${tasks.length} scheduled job(s)`);
}

/** Stop all jobs (called on SIGTERM/SIGINT). */
export function stopCronJobs() {
  for (const task of tasks) {
    try { task.stop(); } catch { /* ignore */ }
  }
  tasks.length = 0;
}

/**
 * Exports for manual testing / admin triggers.
 * Useful when verifying without waiting for the scheduled tick.
 */
export const jobs = {
  abandonedCart: runAbandonedCartJob,
  lowStock: runLowStockJob,
  couponExpiry: runCouponExpiryJob,
  unpaidOrderExpiry: runUnpaidOrderExpiryJob,
};
