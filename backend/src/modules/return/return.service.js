import ApiError from '../../utils/ApiError.js';
import { RETURN_STATUS, ORDER_STATUS } from '../../constants/index.js';
import Order from '../order/order.model.js';
import * as inventoryService from '../product/inventory.service.js';
import * as returnRepo from './return.repository.js';
import { refundOrder } from '../payment/refund.service.js';

/** One line for the return's history describing where the money went */
function describeRefund(r) {
  const parts = [];
  if (r.amount > 0) parts.push(`₹${r.amount} refunded via gateway (${r.status})`);
  if (r.status === 'failed') parts.push(`gateway refund failed: ${r.error} — retry from the order page`);
  if (r.status === 'conflict') parts.push('another refund for this order was in progress — check the order');
  if (r.manualAmount > 0) parts.push(`₹${r.manualAmount} to refund manually`);
  return parts.join('; ') || 'No refund was due';
}

const VALID_TRANSITIONS = {
  [RETURN_STATUS.REQUESTED]: [RETURN_STATUS.APPROVED, RETURN_STATUS.REJECTED],
  [RETURN_STATUS.APPROVED]: [RETURN_STATUS.SHIPPED_BACK],
  [RETURN_STATUS.SHIPPED_BACK]: [RETURN_STATUS.RECEIVED],
  [RETURN_STATUS.RECEIVED]: [RETURN_STATUS.COMPLETED],
};

// ── Customer: request return ────────────────────────────────────────
export const requestReturn = async (userId, { orderId, reason, items }) => {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('This order does not belong to you');
  }
  // Check if return already exists (before status check)
  const existing = await returnRepo.findByOrder(orderId);
  if (existing) throw ApiError.conflict('Return request already exists for this order');

  if (![ORDER_STATUS.DELIVERED, ORDER_STATUS.RETURN_REQUESTED].includes(order.orderStatus)) {
    throw ApiError.badRequest('Can only return delivered orders');
  }

  // Every returned item must be a line of THIS order, in at most the ordered
  // quantity. (Otherwise a "return" could add arbitrary stock.)
  if (!Array.isArray(items) || items.length === 0) {
    throw ApiError.badRequest('Select at least one item to return');
  }
  const remaining = new Map(); // "productId:variantId" -> qty still returnable
  for (const line of order.items) {
    const key = `${line.product}:${line.variant || ''}`;
    remaining.set(key, (remaining.get(key) || 0) + line.quantity);
  }
  const validatedItems = items.map((it) => {
    const product = String(it.product?._id || it.product || '');
    // If the customer didn't name a variant, match the order line for that product
    const variant =
      it.variant ??
      order.items.find((l) => String(l.product) === product)?.variant ??
      null;
    const key = `${product}:${variant || ''}`;
    const qty = Number(it.quantity);
    const left = remaining.get(key) || 0;
    if (!Number.isInteger(qty) || qty < 1 || qty > left) {
      throw ApiError.badRequest('Return items must match the items and quantities of this order');
    }
    remaining.set(key, left - qty);
    return { product, variant, quantity: qty, reason: it.reason || '' };
  });

  const returnRequest = await returnRepo.create({
    order: orderId,
    user: userId,
    reason,
    items: validatedItems,
    statusHistory: [{ status: RETURN_STATUS.REQUESTED, note: 'Return requested by customer' }],
  });

  // Update order status
  order.orderStatus = ORDER_STATUS.RETURN_REQUESTED;
  order.statusHistory.push({ status: ORDER_STATUS.RETURN_REQUESTED, note: reason });
  await order.save();

  return returnRequest;
};

// ── Customer: get my returns ────────────────────────────────────────
export const getMyReturns = (userId) => returnRepo.findByUser(userId);

// ── Admin: get all ──────────────────────────────────────────────────
export const getAll = (queryParams) => returnRepo.findAll(queryParams);

export const getById = async (id) => {
  const ret = await returnRepo.findById(id);
  if (!ret) throw ApiError.notFound('Return request not found');
  return ret;
};

// ── Admin: update status ────────────────────────────────────────────
export const updateStatus = async (returnId, { status, note, refundAmount }, adminId) => {
  const ret = await returnRepo.findById(returnId);
  if (!ret) throw ApiError.notFound('Return request not found');

  // Validate transition
  const allowed = VALID_TRANSITIONS[ret.status];
  if (!allowed || !allowed.includes(status)) {
    throw ApiError.badRequest(`Cannot transition from "${ret.status}" to "${status}"`);
  }

  ret.status = status;
  ret.statusHistory.push({ status, note, updatedBy: adminId });

  const order = await Order.findById(ret.order);

  if (refundAmount !== undefined) {
    const amount = Number(refundAmount);
    const max = Number(order?.total || 0);
    if (Number.isNaN(amount) || amount < 0 || amount > max) {
      throw ApiError.badRequest(`Refund amount must be between 0 and the order total (₹${max})`);
    }
    ret.refundAmount = amount;
  }

  // On completion: restore stock, mark the order returned, and send the
  // refund back through the gateway the customer paid with.
  let refund = null;
  if (status === RETURN_STATUS.COMPLETED) {
    for (const item of ret.items) {
      await inventoryService.releaseStock(item.product, item.variant || null, item.quantity);
    }

    if (order) {
      order.orderStatus = ORDER_STATUS.RETURNED;
      order.statusHistory.push({ status: ORDER_STATUS.RETURNED, note: 'Return completed', updatedBy: adminId });
      await order.save();

      if (ret.refundAmount > 0) {
        refund = await refundOrder(order._id, {
          amount: ret.refundAmount,
          reason: `Return ${ret._id} completed`,
          source: 'return',
          initiatedBy: adminId,
        });
        ret.statusHistory.push({ status, note: describeRefund(refund), updatedBy: adminId });

        // Cash orders (or the part above what was paid online) are refunded
        // by hand — record it so the order shows the full refunded amount
        if (refund.manualAmount > 0) {
          await Order.updateOne(
            { _id: order._id },
            {
              $inc: { refundAmount: refund.manualAmount },
              $set: { refundedAt: new Date() },
              $push: {
                statusHistory: {
                  status: ORDER_STATUS.RETURNED,
                  note: `Refund ₹${refund.manualAmount} to the customer manually (cash / UPI / bank transfer)`,
                  updatedBy: adminId,
                },
              },
            }
          );
        }
      }
    }
  }

  await returnRepo.save(ret);
  // `refund` tells the admin UI what happened to the money
  return refund ? Object.assign(ret.toJSON(), { refund }) : ret;
};
