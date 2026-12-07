/**
 * Refund tests — gateway refunds on cancel, late payment, returns and the
 * admin refund action, including the double-refund protections.
 *
 * Razorpay is replaced with a fake client through the integrations registry
 * (no network, no real keys). Run: node src/test/refundTest.js
 */

import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import crypto from 'crypto';
import mongoose from 'mongoose';
import testMongoUri from './testDb.js';
import '../integrations/index.js';
import { registerProvider, getProvider } from '../integrations/registry.js';
import { invalidate } from '../integrations/resolver.js';
import Order from '../modules/order/order.model.js';
import Payment from '../modules/payment/payment.model.js';
import User from '../modules/auth/auth.model.js';
import ReturnRequest from '../modules/return/return.model.js';
import { cancelOrder } from '../modules/order/order.service.js';
import { refundOrder, refundIfCancelled } from '../modules/payment/refund.service.js';
import { handleRazorpayWebhook } from '../modules/payment/payment.service.js';
import { updateStatus as updateReturnStatus } from '../modules/return/return.service.js';

process.env.DISABLE_CRON = 'true';

// ── Fake Razorpay ───────────────────────────────────────────────────
const WEBHOOK_SECRET = 'test_webhook_secret';
const gateway = { calls: [], failNext: false, delayMs: 0 };
const fakeRazorpay = {
  payments: {
    async refund(paymentId, params) {
      if (gateway.delayMs) await new Promise((r) => setTimeout(r, gateway.delayMs));
      gateway.calls.push({ paymentId, ...params });
      if (gateway.failNext) {
        gateway.failNext = false;
        const err = new Error('Bad request');
        err.error = { description: 'The refund amount exceeds the balance' };
        throw err;
      }
      return { id: `rfnd_${gateway.calls.length}`, status: 'processed' };
    },
  },
};
registerProvider({
  ...getProvider('razorpay'),
  fromEnv: () => ({ keyId: 'rzp_test_fake', keySecret: 'fake_secret', webhookSecret: WEBHOOK_SECRET }),
  buildClient: () => fakeRazorpay,
});
invalidate('razorpay');

// ── Fixtures ────────────────────────────────────────────────────────
let customer;
let admin;
let seq = 0;

async function makeOrder(overrides = {}) {
  seq += 1;
  return Order.create({
    orderNumber: `ORD-TEST-${Date.now()}-${seq}`,
    user: customer._id,
    items: [{
      product: new mongoose.Types.ObjectId(), name: 'Earbuds', quantity: 1,
      unitPrice: 1000, totalPrice: 1000,
    }],
    subtotal: 1000,
    total: 1000,
    paymentMethod: 'razorpay',
    paymentStatus: 'paid',
    paymentId: `pay_${seq}`,
    orderStatus: 'confirmed',
    ...overrides,
  });
}

describe('Refunds', () => {
  before(async () => {
    await mongoose.connect(testMongoUri);
    customer = await User.create({
      firstName: 'Refund', lastName: 'Customer', email: `refund.cust.${Date.now()}@example.com`,
      password: 'TestPass123!', role: 'customer',
    });
    admin = await User.create({
      firstName: 'Refund', lastName: 'Admin', email: `refund.admin.${Date.now()}@example.com`,
      password: 'TestPass123!Long', role: 'super_admin',
    });
  });

  after(async () => {
    await Order.deleteMany({ user: customer._id });
    await Payment.deleteMany({ user: customer._id });
    await ReturnRequest.deleteMany({ user: customer._id });
    await User.deleteMany({ _id: { $in: [customer._id, admin._id] } });
    await mongoose.disconnect();
  });

  beforeEach(() => {
    gateway.calls = [];
    gateway.failNext = false;
    gateway.delayMs = 0;
  });

  it('admin cancelling a paid online order refunds it in full', async () => {
    const order = await makeOrder();
    await Payment.create({ order: order._id, user: customer._id, amount: 1000, method: 'razorpay', status: 'paid', paymentId: order.paymentId });

    const cancelled = await cancelOrder(order._id, 'Out of stock', 'admin', admin._id);

    assert.equal(gateway.calls.length, 1);
    assert.equal(gateway.calls[0].paymentId, order.paymentId);
    assert.equal(gateway.calls[0].amount, 100000, 'amount in paise');
    assert.equal(cancelled.orderStatus, 'cancelled');
    assert.equal(cancelled.paymentStatus, 'refunded');
    assert.equal(cancelled.refunds[0].status, 'processed');
    assert.equal(cancelled.refundAmount, 1000);
    const payment = await Payment.findOne({ order: order._id });
    assert.equal(payment.status, 'refunded');
    assert.equal(payment.refundId, 'rfnd_1');
  });

  it('two cancels at the same moment refund only once', async () => {
    const order = await makeOrder();
    gateway.delayMs = 50;
    const results = await Promise.allSettled([
      cancelOrder(order._id, 'Duplicate click 1', 'admin', admin._id),
      cancelOrder(order._id, 'Duplicate click 2', 'admin', admin._id),
    ]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    assert.equal(gateway.calls.length, 1, 'gateway called once');
  });

  it('customers still cannot cancel a paid online order themselves', async () => {
    const order = await makeOrder();
    await assert.rejects(
      () => cancelOrder(order._id, 'Changed my mind', 'customer', customer._id),
      /contact support/
    );
    assert.equal(gateway.calls.length, 0);
  });

  it('partial refunds add up and can never exceed what was paid', async () => {
    const order = await makeOrder({ orderStatus: 'delivered' });

    const first = await refundOrder(order._id, { amount: 250, reason: 'Goodwill', source: 'manual', initiatedBy: admin._id });
    assert.equal(first.status, 'processed');
    let fresh = await Order.findById(order._id);
    assert.equal(fresh.paymentStatus, 'partially_refunded');

    const tooMuch = await refundOrder(order._id, { amount: 900, reason: 'Over', source: 'manual' });
    assert.equal(tooMuch.amount, 750, 'capped at what is left');
    assert.equal(tooMuch.manualAmount, 150, 'the rest is reported as manual');

    const none = await refundOrder(order._id, { reason: 'Again', source: 'manual' });
    assert.equal(none.status, 'nothing_left');

    fresh = await Order.findById(order._id);
    assert.equal(fresh.paymentStatus, 'refunded');
    assert.equal(fresh.refundAmount, 1000);
  });

  it('parallel refund requests never refund more than was paid', async () => {
    const order = await makeOrder({ orderStatus: 'delivered' });
    gateway.delayMs = 30;
    const results = await Promise.all([
      refundOrder(order._id, { reason: 'A', source: 'manual' }),
      refundOrder(order._id, { reason: 'B', source: 'manual' }),
      refundOrder(order._id, { reason: 'C', source: 'manual' }),
    ]);
    const refunded = results.reduce((sum, r) => sum + r.amount, 0);
    assert.equal(refunded, 1000);
    assert.equal(gateway.calls.length, 1);
  });

  it('a failed gateway refund is recorded and can be retried', async () => {
    const order = await makeOrder({ orderStatus: 'delivered' });
    gateway.failNext = true;

    const failed = await refundOrder(order._id, { reason: 'Try 1', source: 'manual' });
    assert.equal(failed.status, 'failed');
    assert.match(failed.error, /exceeds the balance/);
    let fresh = await Order.findById(order._id);
    assert.equal(fresh.paymentStatus, 'paid', 'nothing refunded yet');
    assert.equal(fresh.refunds[0].status, 'failed');
    assert.ok(fresh.statusHistory.some((h) => /Retry it from the order page/.test(h.note)));

    const retry = await refundOrder(order._id, { reason: 'Try 2', source: 'manual' });
    assert.equal(retry.status, 'processed');
    assert.equal(retry.amount, 1000, 'failed attempt does not reduce what is left');
    fresh = await Order.findById(order._id);
    assert.equal(fresh.paymentStatus, 'refunded');
  });

  it('cancelling a COD order refunds only the paid advance', async () => {
    const order = await makeOrder({
      paymentMethod: 'cod', paymentStatus: 'pending', paymentId: '',
      codAdvance: { amount: 200, paid: true, paymentId: 'pay_adv_1' },
    });
    const cancelled = await cancelOrder(order._id, 'Customer unreachable', 'admin', admin._id);
    assert.equal(gateway.calls.length, 1);
    assert.equal(gateway.calls[0].paymentId, 'pay_adv_1');
    assert.equal(gateway.calls[0].amount, 20000);
    assert.equal(cancelled.refunds[0].target, 'cod_advance');
    assert.equal(cancelled.paymentStatus, 'pending', 'cash balance was never paid');
  });

  it('cancelling an unpaid COD order calls no gateway', async () => {
    const order = await makeOrder({ paymentMethod: 'cod', paymentStatus: 'pending', paymentId: '' });
    await cancelOrder(order._id, 'No longer needed', 'admin', admin._id);
    assert.equal(gateway.calls.length, 0);
  });

  it('money arriving after cancellation is refunded, and a webhook retry does not undo it', async () => {
    const order = await makeOrder({ orderStatus: 'cancelled', paymentStatus: 'pending', paymentId: '' });
    const rzpOrderId = `order_${crypto.randomBytes(4).toString('hex')}`;
    await Payment.create({
      order: order._id, user: customer._id, amount: 1000, method: 'razorpay',
      status: 'pending', metadata: { rzpOrderId, type: 'full' },
    });

    const event = {
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_late_1', order_id: rzpOrderId } } },
    };
    const body = Buffer.from(JSON.stringify(event));
    const sig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(body).digest('hex');

    await handleRazorpayWebhook(body, sig);
    let fresh = await Order.findById(order._id);
    assert.equal(gateway.calls.length, 1, 'refunded once');
    assert.equal(gateway.calls[0].paymentId, 'pay_late_1');
    assert.equal(fresh.paymentStatus, 'refunded');

    // Razorpay retries webhooks — the retry must not flip it back to "paid"
    await handleRazorpayWebhook(body, sig);
    fresh = await Order.findById(order._id);
    assert.equal(fresh.paymentStatus, 'refunded');
    assert.equal(gateway.calls.length, 1, 'no second refund');

    // refundIfCancelled on an already-refunded order is a no-op
    const again = await refundIfCancelled(fresh);
    assert.equal(again.status, 'nothing_left');
  });

  it('completing a return refunds the agreed amount (online) or flags it as manual (COD)', async () => {
    const online = await makeOrder({ orderStatus: 'delivered' });
    const ret = await ReturnRequest.create({
      order: online._id, user: customer._id, reason: 'Defective',
      items: [{ product: online.items[0].product, quantity: 1 }], status: 'received',
    });
    const done = await updateReturnStatus(ret._id, { status: 'completed', note: 'OK', refundAmount: 600 }, admin._id);
    assert.equal(done.refund.status, 'processed');
    assert.equal(gateway.calls[0].amount, 60000);
    const onlineAfter = await Order.findById(online._id);
    assert.equal(onlineAfter.orderStatus, 'returned');
    assert.equal(onlineAfter.paymentStatus, 'partially_refunded');

    const cod = await makeOrder({ orderStatus: 'delivered', paymentMethod: 'cod', paymentStatus: 'paid', paymentId: '' });
    const codRet = await ReturnRequest.create({
      order: cod._id, user: customer._id, reason: 'Wrong size',
      items: [{ product: cod.items[0].product, quantity: 1 }], status: 'received',
    });
    const codDone = await updateReturnStatus(codRet._id, { status: 'completed', note: 'OK', refundAmount: 1000 }, admin._id);
    assert.equal(codDone.refund.status, 'not_applicable');
    assert.equal(codDone.refund.manualAmount, 1000);
    const codAfter = await Order.findById(cod._id);
    assert.equal(codAfter.refundAmount, 1000);
    assert.ok(codAfter.statusHistory.some((h) => /manually/.test(h.note)));
    assert.equal(gateway.calls.length, 1, 'COD return made no gateway call');
  });
});
