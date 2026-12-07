import crypto from 'crypto';
import ApiError from '../../utils/ApiError.js';
import { PAYMENT_METHOD, PAYMENT_STATUS } from '../../constants/index.js';
import { getRazorpay } from '../../config/razorpay.js';
import { getStripe } from '../../config/stripe.js';
import Order from '../order/order.model.js';
import * as paymentRepo from './payment.repository.js';

/**
 * Refunds through the payment gateway (Razorpay or Stripe).
 *
 * Used when an admin/system cancels a paid order, when money arrives for an
 * order that was already cancelled, when a return is completed, and by the
 * admin "Refund" button (also how a failed refund is retried).
 *
 * Safety:
 *   - Every refund is first RESERVED on the order with one atomic update that
 *     only succeeds if (already refunded + this refund) ≤ amount paid. Two
 *     parallel cancels, or a webhook racing the checkout confirmation, can
 *     never refund twice.
 *   - Only then is the gateway called; the outcome (processed / pending /
 *     failed) is written back. A crash in between leaves a visible "pending"
 *     entry rather than money gone with no record.
 *   - Amounts are handled in paise (integers) to avoid rounding drift.
 *   - Cash (COD) payments can't go back through a gateway: callers get the
 *     part that must be refunded by hand as `manualAmount`.
 */

const toPaise = (rupees) => Math.round(Number(rupees) * 100);
const toRupees = (paise) => Math.round(paise) / 100;

/** The gateway payment behind an order that a refund can go back to, if any */
export function gatewayPaymentOf(order) {
  const paidStatuses = [PAYMENT_STATUS.PAID, PAYMENT_STATUS.PARTIALLY_REFUNDED, PAYMENT_STATUS.REFUNDED];
  if (
    [PAYMENT_METHOD.RAZORPAY, PAYMENT_METHOD.STRIPE].includes(order.paymentMethod) &&
    order.paymentId &&
    paidStatuses.includes(order.paymentStatus)
  ) {
    return {
      provider: order.paymentMethod,
      paymentId: order.paymentId,
      paidPaise: toPaise(order.total),
      target: 'full',
    };
  }
  if (order.paymentMethod === PAYMENT_METHOD.COD && order.codAdvance?.paid && order.codAdvance.paymentId) {
    return {
      provider: PAYMENT_METHOD.RAZORPAY,
      paymentId: order.codAdvance.paymentId,
      paidPaise: toPaise(order.codAdvance.amount),
      target: 'cod_advance',
    };
  }
  return null;
}

/** Paise already refunded or on the way (failed attempts don't count) */
const claimedPaise = (order) =>
  (order.refunds || [])
    .filter((r) => r.status !== 'failed')
    .reduce((sum, r) => sum + (r.amountPaise || 0), 0);

/** Same sum, as a MongoDB expression for the atomic reservation */
const CLAIMED_PAISE_EXPR = {
  $sum: {
    $map: {
      input: {
        $filter: {
          input: { $ifNull: ['$refunds', []] },
          cond: { $ne: ['$$this.status', 'failed'] },
        },
      },
      in: '$$this.amountPaise',
    },
  },
};

/** How much can still be refunded through the gateway, in rupees */
export function refundableAmount(order) {
  const pay = gatewayPaymentOf(order);
  if (!pay) return 0;
  return toRupees(Math.max(0, pay.paidPaise - claimedPaise(order)));
}

/** Readable message from a Razorpay/Stripe SDK error */
function gatewayError(err) {
  return (
    err?.error?.description || // Razorpay
    err?.raw?.message ||       // Stripe
    err?.message ||
    'Refund request failed'
  ).slice(0, 300);
}

async function sendToGateway(pay, paise, { key, orderNumber, reason }) {
  if (pay.provider === PAYMENT_METHOD.RAZORPAY) {
    const rzp = await getRazorpay();
    if (!rzp) throw new Error('Razorpay is not configured');
    const res = await rzp.payments.refund(pay.paymentId, {
      amount: paise,
      receipt: key.slice(0, 40),
      notes: { orderNumber, reason: String(reason || '').slice(0, 200) },
    });
    const status = res.status === 'processed' ? 'processed' : res.status === 'failed' ? 'failed' : 'pending';
    return { id: res.id || '', status };
  }

  if (pay.provider === PAYMENT_METHOD.STRIPE) {
    const stripe = await getStripe();
    if (!stripe) throw new Error('Stripe is not configured');
    const res = await stripe.refunds.create(
      { payment_intent: pay.paymentId, amount: paise, metadata: { orderNumber, reason: String(reason || '').slice(0, 200) } },
      { idempotencyKey: key }
    );
    const status = res.status === 'succeeded' ? 'processed'
      : ['failed', 'canceled'].includes(res.status) ? 'failed' : 'pending';
    return { id: res.id || '', status };
  }

  throw new Error(`Refunds are not supported for ${pay.provider}`);
}

/**
 * Refund (part of) what the customer paid for an order through the gateway.
 *
 * @param {string} orderId
 * @param {object} opts
 * @param {number} [opts.amount]  rupees; default = everything still refundable
 * @param {string} opts.reason
 * @param {'cancellation'|'return'|'late_payment'|'manual'} opts.source
 * @param {string} [opts.initiatedBy] user id (null for system)
 * @returns {Promise<{ status: string, amount: number, manualAmount: number,
 *   refundId?: string, error?: string }>}
 *   status: processed | pending | failed | not_applicable | nothing_left | conflict
 */
export async function refundOrder(orderId, { amount, reason, source, initiatedBy = null }) {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  const requestedPaise = amount === undefined || amount === null ? null : toPaise(amount);
  if (requestedPaise !== null && (!Number.isFinite(requestedPaise) || requestedPaise <= 0)) {
    throw ApiError.badRequest('Refund amount must be more than 0');
  }

  const pay = gatewayPaymentOf(order);
  if (!pay) {
    // Nothing was paid through a gateway (e.g. cash on delivery)
    return { status: 'not_applicable', amount: 0, manualAmount: requestedPaise ? toRupees(requestedPaise) : 0 };
  }

  const remaining = pay.paidPaise - claimedPaise(order);
  const paise = Math.min(requestedPaise ?? remaining, remaining);
  const manualAmount = requestedPaise && requestedPaise > paise ? toRupees(requestedPaise - paise) : 0;
  if (paise <= 0) {
    return { status: 'nothing_left', amount: 0, manualAmount };
  }

  // 1) Reserve — atomic, so the total can never exceed what was paid
  const key = `rf_${crypto.randomUUID()}`;
  const reserved = await Order.updateOne(
    { _id: order._id, $expr: { $lte: [{ $add: [CLAIMED_PAISE_EXPR, paise] }, pay.paidPaise] } },
    {
      $push: {
        refunds: {
          key,
          provider: pay.provider,
          paymentId: pay.paymentId,
          target: pay.target,
          amount: toRupees(paise),
          amountPaise: paise,
          status: 'pending',
          reason: String(reason || '').slice(0, 300),
          source,
          initiatedBy,
        },
      },
    }
  );
  if (reserved.modifiedCount !== 1) {
    // Another refund for this order was reserved a moment ago
    return { status: 'conflict', amount: 0, manualAmount };
  }

  // 2) Ask the gateway
  let result;
  try {
    result = await sendToGateway(pay, paise, { key, orderNumber: order.orderNumber, reason });
  } catch (err) {
    result = { id: '', status: 'failed', error: gatewayError(err) };
  }

  // 3) Record the outcome
  const rupees = toRupees(paise);
  const note = result.status === 'failed'
    ? `Refund of ₹${rupees} failed: ${result.error}. Retry it from the order page.`
    : `Refund of ₹${rupees} sent to ${pay.provider} (${result.status})${result.id ? ` — ref ${result.id}` : ''}`;
  await Order.updateOne(
    { _id: order._id, 'refunds.key': key },
    {
      $set: {
        'refunds.$.status': result.status,
        'refunds.$.gatewayRefundId': result.id || '',
        'refunds.$.error': result.error || '',
      },
      $push: { statusHistory: { status: order.orderStatus, note, updatedBy: initiatedBy || undefined } },
    }
  );

  // 4) Keep the order/payment summary fields in step
  const fresh = await Order.findById(order._id);
  const refundedPaise = claimedPaise(fresh);
  const summary = {
    refundAmount: toRupees(refundedPaise),
    refundReason: String(reason || fresh.refundReason || '').slice(0, 300),
  };
  if (result.status !== 'failed') summary.refundedAt = new Date();
  if (pay.target === 'full' && refundedPaise > 0) {
    summary.paymentStatus = refundedPaise >= pay.paidPaise
      ? PAYMENT_STATUS.REFUNDED
      : PAYMENT_STATUS.PARTIALLY_REFUNDED;
  }
  await Order.updateOne({ _id: order._id }, { $set: summary });

  if (pay.target === 'full' && summary.paymentStatus) {
    const payment = await paymentRepo.findByOrder(order._id);
    if (payment) {
      payment.status = summary.paymentStatus;
      if (result.id) payment.refundId = result.id;
      await paymentRepo.save(payment);
    }
  }

  return {
    status: result.status,
    amount: result.status === 'failed' ? 0 : rupees,
    manualAmount,
    refundId: result.id || undefined,
    error: result.error,
  };
}

/**
 * Money arrived for an order that is already cancelled (paid after the
 * unpaid-order expiry ran, or a late webhook): send it straight back.
 * Never throws — payment confirmation must not fail because of this.
 */
export async function refundIfCancelled(order) {
  if (!order || order.orderStatus !== 'cancelled') return null;
  try {
    return await refundOrder(order._id, {
      reason: 'Payment received after the order was cancelled',
      source: 'late_payment',
    });
  } catch (err) {
    console.error('[refund] late-payment refund failed:', err.message);
    return null;
  }
}
