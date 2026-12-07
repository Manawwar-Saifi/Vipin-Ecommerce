import crypto from 'crypto';
import mongoose from 'mongoose';
import ApiError from '../../utils/ApiError.js';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD, COUPON_TYPE } from '../../constants/index.js';
import Product from '../product/product.model.js';
import User from '../auth/auth.model.js';
import Settings from '../settings/settings.model.js';
import Order from './order.model.js';
import { refundOrder, gatewayPaymentOf } from '../payment/refund.service.js';
import * as orderRepo from './order.repository.js';
import * as cartService from '../cart/cart.service.js';
import * as cartRepo from '../cart/cart.repository.js';
import * as couponService from '../coupon/coupon.service.js';
import * as shippingService from '../shipping/shipping.service.js';
import * as taxService from '../tax/tax.service.js';
import * as inventoryService from '../product/inventory.service.js';
import {
  sendOrderConfirmationEmail,
  sendOrderShippedEmail,
  sendOrderDeliveredEmail,
  sendOrderCancelledEmail,
} from '../../utils/email.js';

// ── Generate order number: ORD-20260401-XXXX ────────────────────────
function generateOrderNumber() {
  const date = new Date();
  const datePart = date.toISOString().slice(0, 10).replace(/-/g, '');
  // 8 hex chars (~4 billion per day) — collisions are practically impossible
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

/** Fire-and-forget email helper: never throws, never leaves a rejected promise. */
function notifyUser(userId, send, label) {
  User.findById(userId)
    .then((user) => (user ? send(user) : null))
    .catch((err) => console.error(`[order] ${label} email failed:`, err.message));
}

/** order.user may be a populated document or a raw ObjectId */
const ownerIdOf = (order) => (order.user?._id || order.user).toString();

// ── Place Order ─────────────────────────────────────────────────────
/**
 * The main checkout orchestration:
 * 1. Validate cart
 * 2. Snapshot item prices
 * 3. Apply coupon (if any)
 * 4. Calculate shipping
 * 5. Calculate tax
 * 6. Reserve stock
 * 7. Create order
 * 8. Clear cart
 * 9. Record coupon usage
 */
export const placeOrder = async (userId, {
  shippingAddress,
  billingAddress,
  shippingMethod = 'standard',
  paymentMethod,
  couponCode,
  customerNote,
}) => {
  // 1. Validate cart — checks stock, refreshes prices
  const cart = await cartService.validateCart(userId);

  if (!cart.items || cart.items.length === 0) {
    throw ApiError.badRequest('Cart is empty');
  }

  // 2. Snapshot items with current prices
  const orderItems = [];
  let subtotal = 0;
  let totalWeight = 0;

  for (const cartItem of cart.items) {
    const product = await Product.findById(
      cartItem.product._id || cartItem.product
    );
    if (!product) throw ApiError.badRequest(`Product not found: ${cartItem.product}`);

    let unitPrice, regularPrice, name, sku, image;

    if (cartItem.variant) {
      const variant = product.variants.id(cartItem.variant);
      if (!variant) throw ApiError.badRequest('Variant not found');
      unitPrice = variant.salePrice ?? variant.regularPrice;
      regularPrice = variant.regularPrice;
      name = `${product.name} - ${variant.name}`;
      sku = variant.sku || product.sku;
      image = variant.images?.[0]?.url || product.images?.[0]?.url || '';
      totalWeight += (variant.weight || product.weight || 0) * cartItem.quantity;
    } else {
      unitPrice = product.salePrice ?? product.regularPrice;
      regularPrice = product.regularPrice;
      name = product.name;
      sku = product.sku;
      image = product.images?.[0]?.url || '';
      totalWeight += (product.weight || 0) * cartItem.quantity;
    }

    const itemTotal = unitPrice * cartItem.quantity;
    subtotal += itemTotal;

    orderItems.push({
      product: product._id,
      variant: cartItem.variant || null,
      name,
      sku,
      image,
      quantity: cartItem.quantity,
      unitPrice,
      regularPrice,
      totalPrice: itemTotal,
    });
  }

  // 3. Apply coupon
  let discount = 0;
  let couponData = { code: '', type: '', value: 0, discountAmount: 0 };
  let couponId = null;
  let freeShippingCoupon = false;

  if (couponCode) {
    const { coupon, discountAmount } = await couponService.validateAndCalculate(
      couponCode, subtotal, cart.items.length, userId, cart.items
    );
    discount = discountAmount;
    couponId = coupon._id;
    couponData = {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discountAmount,
    };
    if (coupon.type === COUPON_TYPE.FREE_SHIPPING) {
      freeShippingCoupon = true;
    }
  }

  // 4. Calculate shipping
  let shippingResult;
  try {
    shippingResult = await shippingService.calculateShipping(
      shippingMethod,
      subtotal - discount,
      totalWeight,
      shippingAddress.country,
      freeShippingCoupon
    );
  } catch (err) {
    // Only fall back to free shipping when the store has NO shipping methods
    // configured at all. An unknown / inactive method chosen by the client is
    // a bad request — otherwise anyone could get free shipping.
    const activeMethods = await shippingService.getActive();
    if (activeMethods?.length > 0) throw err;
    shippingResult = { cost: 0, method: shippingMethod, estimatedDays: { min: 5, max: 10 } };
  }

  // 5. Calculate tax
  const taxResult = await taxService.calculateTax(
    subtotal - discount,
    shippingAddress.country,
    shippingAddress.state
  );

  // 6. Calculate total — inclusive tax is already part of the item prices,
  //    so only exclusive tax is added on top.
  const taxOnTop = taxResult.isInclusive ? 0 : taxResult.taxAmount;
  const total = subtotal - discount + shippingResult.cost + taxOnTop;

  // Resolve COD advance settings (default: no advance). The advance can never
  // exceed the order total.
  let codAdvanceAmount = 0;
  if (paymentMethod === PAYMENT_METHOD.COD) {
    const settings = await Settings.findOne();
    if (settings?.codAdvanceEnabled) {
      const configured = Math.max(0, Number(settings.codAdvanceAmount || 0));
      codAdvanceAmount = Math.min(configured, Math.round(total * 100) / 100);
    }
  }

  // 7. Reserve stock for each item — if any item (or the order insert) fails,
  //    give back what was already reserved so stock doesn't leak.
  const reserved = [];
  const releaseReserved = async () => {
    for (const r of reserved) {
      await inventoryService
        .releaseStock(r.product, r.variant, r.quantity)
        .catch((e) => console.error('[order] stock rollback failed:', e.message));
    }
  };

  const orderId = new mongoose.Types.ObjectId();
  let couponClaimed = false;
  let order;
  try {
    // Claim the coupon use atomically first (enforces usage limits under concurrency)
    if (couponId) {
      await couponService.recordUsage(couponId, userId, orderId);
      couponClaimed = true;
    }

    for (const item of orderItems) {
      await inventoryService.reserveStock(item.product, item.variant, item.quantity);
      reserved.push(item);
    }

    // 8. Create order
    order = await orderRepo.create({
    _id: orderId,
    orderNumber: generateOrderNumber(),
    user: userId,
    items: orderItems,
    shippingAddress,
    billingAddress: billingAddress || shippingAddress,
    shippingMethod: shippingResult.method,
    estimatedDelivery: new Date(
      Date.now() + shippingResult.estimatedDays.max * 24 * 60 * 60 * 1000
    ),
    subtotal,
    discount,
    shippingCost: shippingResult.cost,
    taxRate: taxResult.taxRate,
    taxAmount: taxResult.taxAmount,
    total: Math.round(total * 100) / 100,
    paymentMethod,
    paymentStatus: PAYMENT_STATUS.PENDING,
    coupon: couponData,
    customerNote: customerNote || '',
    codAdvance: {
      amount: codAdvanceAmount,
      paid: false,
    },
    statusHistory: [
      { status: ORDER_STATUS.PENDING, note: 'Order placed' },
    ],
  });
  } catch (err) {
    await releaseReserved();
    if (couponClaimed) {
      await couponService
        .releaseUsage(couponData.code, userId, orderId)
        .catch((e) => console.error('[order] coupon rollback failed:', e.message));
    }
    throw err;
  }

  // 9. Clear cart
  await cartRepo.clearCart(userId);

  // 11. Increment sold count for each product
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { soldCount: item.quantity },
    });
  }

  // 12. Fire-and-forget order confirmation email
  notifyUser(userId, (user) => sendOrderConfirmationEmail(order, user), 'confirmation');

  return order;
};

// ── Get orders ──────────────────────────────────────────────────────

export const getMyOrders = (userId, queryParams) =>
  orderRepo.findByUser(userId, queryParams);

export const getMyOrderByNumber = async (userId, orderNumber) => {
  const order = await orderRepo.findByOrderNumber(orderNumber);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.user._id.toString() !== userId.toString()) {
    throw ApiError.forbidden('This order does not belong to you');
  }
  return order;
};

export const getAllOrders = (queryParams) =>
  orderRepo.findAll(queryParams);

export const getById = async (id) => {
  const order = await orderRepo.findById(id);
  if (!order) throw ApiError.notFound('Order not found');
  return order;
};

// ── Update Status (Admin) ───────────────────────────────────────────

const VALID_TRANSITIONS = {
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [ORDER_STATUS.RETURN_REQUESTED],
  [ORDER_STATUS.RETURN_REQUESTED]: [ORDER_STATUS.RETURNED],
  [ORDER_STATUS.RETURNED]: [ORDER_STATUS.REFUNDED],
};

export const updateStatus = async (orderId, { status, note, trackingNumber, trackingUrl, estimatedDelivery }, adminId) => {
  const order = await orderRepo.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  // Validate status transition
  const allowed = VALID_TRANSITIONS[order.orderStatus];
  if (!allowed || !allowed.includes(status)) {
    throw ApiError.badRequest(
      `Cannot transition from "${order.orderStatus}" to "${status}"`
    );
  }

  // Cancelling must release stock / coupon and flag refunds — always go
  // through cancelOrder rather than just flipping the status.
  if (status === ORDER_STATUS.CANCELLED) {
    return cancelOrder(orderId, note || 'Cancelled by admin', 'admin', adminId);
  }

  // A COD order that requires an advance can't be confirmed until it's paid
  if (
    status === ORDER_STATUS.CONFIRMED &&
    order.paymentMethod === PAYMENT_METHOD.COD &&
    order.codAdvance?.amount > 0 &&
    !order.codAdvance.paid
  ) {
    throw ApiError.badRequest('The COD advance for this order has not been paid yet');
  }

  order.orderStatus = status;
  order.statusHistory.push({
    status,
    note: note || '',
    updatedBy: adminId,
  });

  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (trackingUrl) order.trackingUrl = trackingUrl;
  if (estimatedDelivery) order.estimatedDelivery = new Date(estimatedDelivery);

  // Auto-update payment status for COD on delivery
  if (status === ORDER_STATUS.DELIVERED && order.paymentMethod === PAYMENT_METHOD.COD) {
    order.paymentStatus = PAYMENT_STATUS.PAID;
    order.paidAt = new Date();
  }

  await orderRepo.save(order);

  // Fire status-specific email (fire-and-forget, never blocks status change)
  if (status === ORDER_STATUS.SHIPPED) {
    notifyUser(ownerIdOf(order), (user) => sendOrderShippedEmail(order, user), 'shipped');
  } else if (status === ORDER_STATUS.DELIVERED) {
    notifyUser(ownerIdOf(order), (user) => sendOrderDeliveredEmail(order, user), 'delivered');
  }

  return order;
};

// ── Cancel Order ────────────────────────────────────────────────────

export const cancelOrder = async (orderId, reason, cancelledBy, userId) => {
  const order = await orderRepo.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  const isCustomer = cancelledBy === 'customer';

  // Customers may only cancel their own orders
  if (isCustomer && ownerIdOf(order) !== userId.toString()) {
    throw ApiError.forbidden('This order does not belong to you');
  }

  // Customers can cancel before processing; staff/system also while processing
  // (i.e. any time before it ships)
  const cancellable = isCustomer
    ? [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED]
    : [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING];
  if (!cancellable.includes(order.orderStatus)) {
    throw ApiError.badRequest(
      isCustomer
        ? 'Order can only be cancelled before processing'
        : 'Order can only be cancelled before it ships'
    );
  }

  // A paid online order can only be cancelled by staff (they decide on the
  // refund); customers are pointed to support.
  const paidOnline =
    order.paymentMethod !== PAYMENT_METHOD.COD && order.paymentStatus === PAYMENT_STATUS.PAID;
  if (paidOnline && isCustomer) {
    throw ApiError.badRequest(
      'This order is already paid. Please contact support to cancel it and receive a refund.'
    );
  }

  // Claim the cancellation atomically: only one request can move the order
  // out of a cancellable status, so two parallel cancels can't both release
  // stock or both trigger a refund.
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, orderStatus: { $in: cancellable } },
    {
      $set: {
        orderStatus: ORDER_STATUS.CANCELLED,
        cancelReason: reason,
        cancelledAt: new Date(),
        cancelledBy,
      },
      $push: {
        statusHistory: {
          status: ORDER_STATUS.CANCELLED,
          note: `Cancelled by ${cancelledBy}: ${reason}`,
          updatedBy: userId || undefined,
        },
      },
    },
    { returnDocument: 'after' }
  );
  if (!claimed) {
    throw ApiError.conflict('This order was just cancelled or updated. Refresh and try again.');
  }

  // Release stock
  for (const item of claimed.items) {
    await inventoryService.releaseStock(item.product, item.variant, item.quantity);
  }

  // Decrement sold count
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { soldCount: -item.quantity },
    });
  }

  // Release coupon usage so a cancelled order doesn't consume the customer's use
  if (order.coupon?.code) {
    couponService
      .releaseUsage(order.coupon.code, ownerIdOf(order), order._id)
      .catch((err) => console.error('[order] coupon release failed:', err.message));
  }

  // Money already taken (online payment or COD advance) goes back
  // automatically. A failed refund is recorded on the order for an admin to
  // retry — it never blocks the cancellation itself.
  if (gatewayPaymentOf(claimed)) {
    try {
      await refundOrder(claimed._id, {
        reason: `Order cancelled: ${reason}`,
        source: 'cancellation',
        initiatedBy: isCustomer ? null : userId,
      });
    } catch (err) {
      console.error('[order] refund after cancel failed:', err.message);
    }
  }

  const cancelled = await orderRepo.findById(claimed._id);

  // Notify the customer
  notifyUser(ownerIdOf(cancelled), (user) => sendOrderCancelledEmail(cancelled, user), 'cancelled');

  return cancelled;
};

// ── Add Admin Note ──────────────────────────────────────────────────

export const addNote = async (orderId, note, adminId) => {
  const order = await orderRepo.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  order.adminNotes.push({ note, createdBy: adminId });
  await orderRepo.save(order);
  return order;
};

// ── Add Tracking Event ─────────────────────────────────────────────

export const addTrackingEvent = async (orderId, { status, description, location, source = 'manual', carrier, trackingId }, adminId) => {
  const order = await orderRepo.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  order.trackingEvents.push({
    status,
    description: description || '',
    location: location || '',
    source,
    carrier: carrier || '',
    trackingId: trackingId || '',
  });

  // Update top-level tracking fields from latest event
  if (source === 'carrier' && trackingId) {
    order.trackingNumber = trackingId;
  }

  await orderRepo.save(order);
  return order;
};
