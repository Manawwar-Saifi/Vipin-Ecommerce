import ApiError from '../../utils/ApiError.js';
import { RETURN_STATUS, ORDER_STATUS } from '../../constants/index.js';
import Order from '../order/order.model.js';
import * as inventoryService from '../product/inventory.service.js';
import * as returnRepo from './return.repository.js';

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

  const returnRequest = await returnRepo.create({
    order: orderId,
    user: userId,
    reason,
    items,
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

  if (refundAmount !== undefined) ret.refundAmount = refundAmount;

  // On completion: restore stock + update order
  if (status === RETURN_STATUS.COMPLETED) {
    for (const item of ret.items) {
      await inventoryService.releaseStock(item.product, null, item.quantity);
    }

    const order = await Order.findById(ret.order);
    if (order) {
      order.orderStatus = ORDER_STATUS.RETURNED;
      order.statusHistory.push({ status: ORDER_STATUS.RETURNED, note: 'Return completed', updatedBy: adminId });
      order.refundAmount = ret.refundAmount;
      order.refundedAt = new Date();
      await order.save();
    }
  }

  await returnRepo.save(ret);
  return ret;
};
