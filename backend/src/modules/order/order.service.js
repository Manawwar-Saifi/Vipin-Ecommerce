import mongoose from 'mongoose';
import ApiError from '../../utils/ApiError.js';
import { ORDER_STATUS, PAYMENT_STATUS, PAYMENT_METHOD, COUPON_TYPE } from '../../constants/index.js';
import Product from '../product/product.model.js';
import User from '../auth/auth.model.js';
import Settings from '../settings/settings.model.js';
import { getRazorpay, getRazorpayCreds } from '../../config/razorpay.js';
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
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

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
  } catch {
    // If no shipping methods configured, default to 0
    shippingResult = { cost: 0, method: shippingMethod, estimatedDays: { min: 5, max: 10 } };
  }

  // 5. Calculate tax
  const taxResult = await taxService.calculateTax(
    subtotal - discount,
    shippingAddress.country,
    shippingAddress.state
  );

  // 6. Calculate total
  const total = subtotal - discount + shippingResult.cost + taxResult.taxAmount;

  // 7. Reserve stock for each item
  for (const item of orderItems) {
    await inventoryService.reserveStock(item.product, item.variant, item.quantity);
  }

  // 8. Create order
  // Resolve COD advance settings (default: no advance)
  let codAdvanceAmount = 0;
  if (paymentMethod === PAYMENT_METHOD.COD) {
    const settings = await Settings.findOne();
    if (settings?.codAdvanceEnabled) {
      codAdvanceAmount = Number(settings.codAdvanceAmount || 0);
    }
  }

  const order = await orderRepo.create({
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

  // 9. Clear cart
  await cartRepo.clearCart(userId);

  // 10. Record coupon usage
  if (couponId) {
    await couponService.recordUsage(couponId, userId, order._id);
  }

  // 11. Increment sold count for each product
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { soldCount: item.quantity },
    });
  }

  // 12. Fire-and-forget order confirmation email
  User.findById(userId).then((user) => {
    if (user) {
      sendOrderConfirmationEmail(order, user).catch((err) =>
        console.error('[order] confirmation email failed:', err.message)
      );
    }
  });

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
  User.findById(order.user).then((user) => {
    if (!user) return;
    if (status === ORDER_STATUS.SHIPPED) {
      sendOrderShippedEmail(order, user).catch((err) =>
        console.error('[order] shipped email failed:', err.message)
      );
    } else if (status === ORDER_STATUS.DELIVERED) {
      sendOrderDeliveredEmail(order, user).catch((err) =>
        console.error('[order] delivered email failed:', err.message)
      );
    }
  });

  return order;
};

// ── Cancel Order ────────────────────────────────────────────────────

export const cancelOrder = async (orderId, reason, cancelledBy, userId) => {
  const order = await orderRepo.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  // Can only cancel if pending or confirmed
  if (![ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED].includes(order.orderStatus)) {
    throw ApiError.badRequest('Order can only be cancelled before processing');
  }

  order.orderStatus = ORDER_STATUS.CANCELLED;
  order.cancelReason = reason;
  order.cancelledAt = new Date();
  order.cancelledBy = cancelledBy;
  order.statusHistory.push({
    status: ORDER_STATUS.CANCELLED,
    note: `Cancelled by ${cancelledBy}: ${reason}`,
    updatedBy: userId,
  });

  // Release stock
  for (const item of order.items) {
    await inventoryService.releaseStock(item.product, item.variant, item.quantity);
  }

  // Refund COD advance if paid
  if (order.paymentMethod === PAYMENT_METHOD.COD && order.codAdvance?.paid && order.codAdvance.paymentId) {
    try {
      const rzp = await getRazorpay();
      const rzpCreds = await getRazorpayCreds();
      if (rzp && rzpCreds?.keySecret) {
        const advanceAmountPaise = Math.round(Number(order.codAdvance.amount) * 100);
        await rzp.refunds.create({
          payment_id: order.codAdvance.paymentId,
          amount: advanceAmountPaise,
          notes: { orderId: order._id.toString(), orderNumber: order.orderNumber, reason: 'COD order cancelled' },
        });
        order.codAdvance.paymentId = `${order.codAdvance.paymentId}:refunded`;
      }
    } catch (err) {
      // Log but don't fail cancellation — refund can be processed manually
      // eslint-disable-next-line no-console
      console.error('[order] COD advance refund failed:', err.message);
    }
  }

  // Decrement sold count
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { soldCount: -item.quantity },
    });
  }

  await orderRepo.save(order);

  // Notify the customer
  User.findById(order.user).then((user) => {
    if (user) {
      sendOrderCancelledEmail(order, user).catch((err) =>
        console.error('[order] cancelled email failed:', err.message)
      );
    }
  });

  return order;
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
