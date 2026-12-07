import crypto from 'crypto';
import ApiError from '../../utils/ApiError.js';
import { PAYMENT_STATUS, PAYMENT_METHOD } from '../../constants/index.js';
import { getRazorpay, getRazorpayCreds } from '../../config/razorpay.js';
import { getStripe, getStripeCreds } from '../../config/stripe.js';
import Order from '../order/order.model.js';
import * as paymentRepo from './payment.repository.js';
import { refundIfCancelled } from './refund.service.js';

/**
 * Payment service — Razorpay + Stripe + COD.
 *
 * Razorpay flow:
 *   1. createPaymentIntent → razorpay.orders.create() → returns { rzpOrderId, keyId, amount }
 *   2. Frontend opens checkout modal with that rzpOrderId
 *   3. On success, frontend posts { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 *      to confirmPayment, which verifies HMAC-SHA256(orderId|paymentId, keySecret) === signature
 *
 * Stripe flow:
 *   1. createPaymentIntent → stripe.paymentIntents.create() → returns { clientSecret }
 *   2. Frontend confirms with stripe.js, posts { paymentIntentId } to confirmPayment
 *   3. We re-fetch the intent and check status === 'succeeded'
 *
 * Webhooks (best-effort async confirmation) update orders directly and are
 * idempotent against confirmPayment.
 */

const ensureOwnership = (order, userId) => {
  if (order.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('This order does not belong to you');
  }
};

/** Constant-time comparison of two hex/ASCII strings. */
const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/** Verify Razorpay checkout signature: HMAC-SHA256(orderId|paymentId, keySecret). */
const verifyRazorpaySignature = (keySecret, razorpayOrderId, razorpayPaymentId, signature) => {
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return safeEqual(expected, signature);
};

/**
 * Make sure the Razorpay order the client paid is the one WE created for this
 * order (and for this purpose). Without this, a valid signature from a cheap
 * order could be replayed against an expensive one.
 */
const assertRazorpayOrderBelongsTo = async (order, razorpayOrderId, type) => {
  const payment = await paymentRepo.findByOrder(order._id);
  const storedRzpOrderId = payment?.metadata?.rzpOrderId;
  const storedType = payment?.metadata?.type === 'cod_advance' ? 'cod_advance' : 'full';
  if (!storedRzpOrderId || storedRzpOrderId !== razorpayOrderId || storedType !== type) {
    throw ApiError.badRequest('Payment does not match this order');
  }
  return payment;
};

const CANCELLED_PAYMENT_NOTE =
  'Payment received after the order was cancelled — refunding it automatically';

// Payment already recorded (a later refund must not be overwritten by a
// duplicate confirmation or webhook)
const SETTLED_STATUSES = [
  PAYMENT_STATUS.PAID,
  PAYMENT_STATUS.PARTIALLY_REFUNDED,
  PAYMENT_STATUS.REFUNDED,
];

// ── Create Payment Intent ───────────────────────────────────────────
export const createPaymentIntent = async (orderId, userId) => {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  ensureOwnership(order, userId);

  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    throw ApiError.badRequest('Order is already paid');
  }
  if (order.paymentMethod === PAYMENT_METHOD.COD) {
    throw ApiError.badRequest('COD orders do not require a payment intent');
  }

  // ── Razorpay ────────────────────────────────────────────────────
  if (order.paymentMethod === PAYMENT_METHOD.RAZORPAY) {
    const rzp = await getRazorpay();
    const rzpCreds = await getRazorpayCreds();
    if (!rzp || !rzpCreds) {
      throw ApiError.internal('Razorpay is not configured. Set credentials in Admin → Integrations → Razorpay.');
    }

    const amountPaise = Math.round(Number(order.total) * 100);
    const rzpOrder = await rzp.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: { orderId: order._id.toString(), orderNumber: order.orderNumber },
    });

    let payment = await paymentRepo.findByOrder(order._id);
    const data = {
      order: order._id,
      user: userId,
      amount: order.total,
      currency: 'INR',
      method: PAYMENT_METHOD.RAZORPAY,
      status: PAYMENT_STATUS.PENDING,
      paymentId: rzpOrder.id,
      metadata: { rzpOrderId: rzpOrder.id, raw: rzpOrder },
    };
    if (payment) {
      Object.assign(payment, data);
      await paymentRepo.save(payment);
    } else {
      payment = await paymentRepo.create(data);
    }

    return {
      provider: 'razorpay',
      rzpOrderId: rzpOrder.id,
      keyId: rzpCreds.keyId,
      amount: amountPaise,
      currency: 'INR',
      orderNumber: order.orderNumber,
      paymentId: payment._id,
    };
  }

  // ── Stripe ──────────────────────────────────────────────────────
  if (order.paymentMethod === PAYMENT_METHOD.STRIPE) {
    const stripe = await getStripe();
    if (!stripe) {
      throw ApiError.internal('Stripe is not configured. Set credentials in Admin → Integrations → Stripe.');
    }

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(Number(order.total) * 100),
      currency: 'inr',
      automatic_payment_methods: { enabled: true },
      metadata: { orderId: order._id.toString(), orderNumber: order.orderNumber },
    });

    let payment = await paymentRepo.findByOrder(order._id);
    const data = {
      order: order._id,
      user: userId,
      amount: order.total,
      currency: 'INR',
      method: PAYMENT_METHOD.STRIPE,
      status: PAYMENT_STATUS.PENDING,
      paymentId: intent.id,
      metadata: { stripeIntentId: intent.id, clientSecret: intent.client_secret },
    };
    if (payment) {
      Object.assign(payment, data);
      await paymentRepo.save(payment);
    } else {
      payment = await paymentRepo.create(data);
    }

    return {
      provider: 'stripe',
      clientSecret: intent.client_secret,
      intentId: intent.id,
      amount: intent.amount,
      currency: 'inr',
      orderNumber: order.orderNumber,
      paymentId: payment._id,
    };
  }

  throw ApiError.badRequest('Unsupported payment method');
};

// ── Confirm Payment ─────────────────────────────────────────────────
export const confirmPayment = async (body, userId) => {
  const { orderId, method } = body;
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (userId) ensureOwnership(order, userId);

  // Idempotent: if already paid (or since refunded), return current state
  if (SETTLED_STATUSES.includes(order.paymentStatus)) {
    const existing = await paymentRepo.findByOrder(orderId);
    return { order, payment: existing };
  }

  let providerTxnId = '';
  let rawProviderPayload = {};

  if (method === PAYMENT_METHOD.RAZORPAY) {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw ApiError.badRequest('Razorpay response fields are required');
    }

    const rzpCreds = await getRazorpayCreds();
    if (!rzpCreds?.keySecret) throw ApiError.internal('Razorpay is not configured');

    if (!verifyRazorpaySignature(rzpCreds.keySecret, razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
      throw ApiError.badRequest('Razorpay signature verification failed');
    }
    await assertRazorpayOrderBelongsTo(order, razorpayOrderId, 'full');

    providerTxnId = razorpayPaymentId;
    rawProviderPayload = { razorpayOrderId, razorpayPaymentId, razorpaySignature };
  } else if (method === PAYMENT_METHOD.STRIPE) {
    const { stripeIntentId } = body;
    if (!stripeIntentId) throw ApiError.badRequest('stripeIntentId is required');

    const stripe = await getStripe();
    if (!stripe) throw ApiError.internal('Stripe is not configured');

    const intent = await stripe.paymentIntents.retrieve(stripeIntentId);
    if (intent.status !== 'succeeded') {
      throw ApiError.badRequest(`Stripe payment not completed (status: ${intent.status})`);
    }
    // The intent must have been created for THIS order, for its full amount
    if (
      intent.metadata?.orderId !== order._id.toString() ||
      intent.amount_received < Math.round(Number(order.total) * 100)
    ) {
      throw ApiError.badRequest('Payment does not match this order');
    }
    providerTxnId = intent.id;
    rawProviderPayload = { intentId: intent.id, status: intent.status };
  } else {
    throw ApiError.badRequest('Unsupported payment method');
  }

  // Mark order paid + auto-confirm (a cancelled order stays cancelled and is
  // flagged so an admin can refund it)
  order.paymentStatus = PAYMENT_STATUS.PAID;
  order.paymentId = providerTxnId;
  order.paidAt = new Date();
  if (order.orderStatus === 'pending') {
    order.orderStatus = 'confirmed';
    order.statusHistory.push({ status: 'confirmed', note: 'Auto-confirmed after payment' });
  } else if (order.orderStatus === 'cancelled') {
    order.statusHistory.push({ status: 'cancelled', note: CANCELLED_PAYMENT_NOTE });
  }
  await order.save();

  // Upsert payment record
  let payment = await paymentRepo.findByOrder(orderId);
  if (payment) {
    payment.status = PAYMENT_STATUS.PAID;
    payment.paymentId = providerTxnId;
    payment.metadata = { ...(payment.metadata || {}), ...rawProviderPayload };
    await paymentRepo.save(payment);
  } else {
    payment = await paymentRepo.create({
      order: orderId,
      user: order.user,
      amount: order.total,
      currency: 'INR',
      method,
      status: PAYMENT_STATUS.PAID,
      paymentId: providerTxnId,
      metadata: rawProviderPayload,
    });
  }

  // Paid for an order that was cancelled meanwhile → send the money back
  if (await refundIfCancelled(order)) {
    return { order: await Order.findById(order._id), payment: await paymentRepo.findByOrder(orderId) };
  }

  return { order, payment };
};

// ── Webhooks ────────────────────────────────────────────────────────
export const handleRazorpayWebhook = async (rawBody, signatureHeader) => {
  const rzpCreds = await getRazorpayCreds();
  if (!rzpCreds?.keySecret) return { ignored: true };
  if (!Buffer.isBuffer(rawBody) || rawBody.length === 0 || !signatureHeader) {
    throw ApiError.badRequest('Invalid Razorpay webhook payload');
  }

  const expected = crypto
    .createHmac('sha256', rzpCreds.webhookSecret || rzpCreds.keySecret)
    .update(rawBody)
    .digest('hex');

  if (!safeEqual(expected, signatureHeader)) {
    throw ApiError.badRequest('Invalid Razorpay webhook signature');
  }

  const event = JSON.parse(rawBody.toString('utf8'));

  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const rzpOrderId = event.payload?.payment?.entity?.order_id || event.payload?.order?.entity?.id;
    const rzpPaymentId = event.payload?.payment?.entity?.id;
    const payment = rzpOrderId ? await paymentRepo.findByRzpOrderId(rzpOrderId) : null;
    if (payment && !SETTLED_STATUSES.includes(payment.status)) {
      const order = await Order.findById(payment.order);
      const isCodAdvance = payment.metadata?.type === 'cod_advance';

      if (order && isCodAdvance) {
        // COD advance only — the balance is still due on delivery, so the
        // order must NOT be marked fully paid.
        if (!order.codAdvance?.paid) {
          order.codAdvance.paid = true;
          order.codAdvance.paidAt = new Date();
          if (rzpPaymentId) order.codAdvance.paymentId = rzpPaymentId;
          if (order.orderStatus === 'cancelled') {
            order.statusHistory.push({ status: 'cancelled', note: CANCELLED_PAYMENT_NOTE });
          }
          await order.save();
        }
      } else if (order && !SETTLED_STATUSES.includes(order.paymentStatus)) {
        order.paymentStatus = PAYMENT_STATUS.PAID;
        order.paidAt = new Date();
        if (rzpPaymentId) order.paymentId = rzpPaymentId;
        if (order.orderStatus === 'pending') {
          order.orderStatus = 'confirmed';
          order.statusHistory.push({ status: 'confirmed', note: 'Auto-confirmed via Razorpay webhook' });
        } else if (order.orderStatus === 'cancelled') {
          order.statusHistory.push({ status: 'cancelled', note: CANCELLED_PAYMENT_NOTE });
        }
        await order.save();
      }
      payment.status = PAYMENT_STATUS.PAID;
      payment.metadata = { ...(payment.metadata || {}), webhook: event };
      await paymentRepo.save(payment);

      // Paid for a cancelled order → refund (after the payment record is saved)
      await refundIfCancelled(order);
    }
  }

  return { handled: true, event: event.event };
};

export const handleStripeWebhook = async (rawBody, signatureHeader) => {
  const stripe = await getStripe();
  const stripeCreds = await getStripeCreds();
  if (!stripe || !stripeCreds?.webhookSecret) return { ignored: true };

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signatureHeader, stripeCreds.webhookSecret);
  } catch (err) {
    throw ApiError.badRequest(`Stripe webhook signature error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    const orderId = intent.metadata?.orderId;
    if (orderId) {
      const order = await Order.findById(orderId);
      const paidEnough =
        order && intent.amount_received >= Math.round(Number(order.total) * 100);
      if (order && paidEnough && !SETTLED_STATUSES.includes(order.paymentStatus)) {
        order.paymentStatus = PAYMENT_STATUS.PAID;
        order.paymentId = intent.id;
        order.paidAt = new Date();
        if (order.orderStatus === 'pending') {
          order.orderStatus = 'confirmed';
          order.statusHistory.push({ status: 'confirmed', note: 'Auto-confirmed via Stripe webhook' });
        } else if (order.orderStatus === 'cancelled') {
          order.statusHistory.push({ status: 'cancelled', note: CANCELLED_PAYMENT_NOTE });
        }
        await order.save();
      }
      let payment = await paymentRepo.findByOrder(orderId);
      if (payment) {
        payment.status = PAYMENT_STATUS.PAID;
        payment.paymentId = intent.id;
        payment.metadata = { ...(payment.metadata || {}), webhook: event.type };
        await paymentRepo.save(payment);
      }
      await refundIfCancelled(order);
    }
  }

  return { handled: true, type: event.type };
};

// ── Get payment for order ───────────────────────────────────────────
export const getByOrder = async (orderId) => {
  const payment = await paymentRepo.findByOrder(orderId);
  if (!payment) throw ApiError.notFound('Payment not found');
  return payment;
};

// ── COD Advance ─────────────────────────────────────────────────────
/**
 * Create a Razorpay order for the COD advance amount.
 * The customer pays this advance upfront; the balance is collected on delivery.
 */
export const createCODAdvanceIntent = async (orderId, userId) => {
  const Order = (await import('../order/order.model.js')).default;
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('This order does not belong to you');
  }
  if (order.paymentMethod !== 'cod') {
    throw ApiError.badRequest('COD advance is only available for COD orders');
  }
  if (!order.codAdvance || order.codAdvance.amount <= 0) {
    throw ApiError.badRequest('No COD advance configured for this order');
  }
  if (order.codAdvance.paid) {
    throw ApiError.badRequest('COD advance already paid');
  }

  const rzp = await getRazorpay();
  const rzpCreds = await getRazorpayCreds();
  if (!rzp || !rzpCreds) {
    throw ApiError.internal('Razorpay is not configured. Set credentials in Admin → Integrations → Razorpay.');
  }

  const amountPaise = Math.round(Number(order.codAdvance.amount) * 100);
  const rzpOrder = await rzp.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: `CODADV-${order.orderNumber}`,
    notes: { orderId: order._id.toString(), orderNumber: order.orderNumber, type: 'cod_advance' },
  });

  // Upsert a payment record for the advance
  let payment = await paymentRepo.findByOrder(order._id);
  const data = {
    order: order._id,
    user: userId,
    amount: order.codAdvance.amount,
    currency: 'INR',
    method: PAYMENT_METHOD.RAZORPAY,
    status: PAYMENT_STATUS.PENDING,
    paymentId: rzpOrder.id,
    metadata: { rzpOrderId: rzpOrder.id, type: 'cod_advance', raw: rzpOrder },
  };
  if (payment) {
    Object.assign(payment, data);
    await paymentRepo.save(payment);
  } else {
    payment = await paymentRepo.create(data);
  }

  return {
    provider: 'razorpay',
    rzpOrderId: rzpOrder.id,
    keyId: rzpCreds.keyId,
    amount: amountPaise,
    currency: 'INR',
    orderNumber: order.orderNumber,
    paymentId: payment._id,
  };
};

/**
 * Confirm COD advance payment after Razorpay checkout.
 * Marks the order's codAdvance as paid but does NOT mark the order fully paid
 * (balance is collected on delivery).
 */
export const confirmCODAdvance = async (body, userId) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;
  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    throw ApiError.badRequest('Razorpay response fields are required');
  }

  const Order = (await import('../order/order.model.js')).default;
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('This order does not belong to you');
  }

  if (order.paymentMethod !== 'cod' || !order.codAdvance || !(order.codAdvance.amount > 0)) {
    throw ApiError.badRequest('This order has no COD advance to pay');
  }

  // Idempotent: already confirmed (e.g. by the webhook) → return current state
  if (order.codAdvance.paid) {
    const existing = await paymentRepo.findByOrder(order._id);
    return { order, payment: existing };
  }

  const rzpCreds = await getRazorpayCreds();
  if (!rzpCreds?.keySecret) throw ApiError.internal('Razorpay is not configured');

  if (!verifyRazorpaySignature(rzpCreds.keySecret, razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    throw ApiError.badRequest('COD advance signature verification failed');
  }
  const payment = await assertRazorpayOrderBelongsTo(order, razorpayOrderId, 'cod_advance');

  // Mark advance as paid on the order
  order.codAdvance.paid = true;
  order.codAdvance.paidAt = new Date();
  order.codAdvance.paymentId = razorpayPaymentId;
  if (order.orderStatus === 'cancelled') {
    order.statusHistory.push({ status: 'cancelled', note: CANCELLED_PAYMENT_NOTE });
  }
  await order.save();

  // Update payment record
  if (payment) {
    payment.status = PAYMENT_STATUS.PAID;
    payment.paymentId = razorpayPaymentId;
    payment.metadata = {
      ...(payment.metadata || {}),
      razorpayPaymentId,
      razorpaySignature,
      codAdvanceConfirmed: true,
    };
    await paymentRepo.save(payment);
  }

  // Advance paid for an order that was cancelled meanwhile → refund it
  if (await refundIfCancelled(order)) {
    return { order: await Order.findById(order._id), payment: await paymentRepo.findByOrder(order._id) };
  }

  return { order, payment };
};
