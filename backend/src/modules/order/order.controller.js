import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as orderService from './order.service.js';
import ApiError from '../../utils/ApiError.js';
import * as refundService from '../payment/refund.service.js';

export const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.user._id, req.body);
  res.status(201).json(ApiResponse.created(order, 'Order placed successfully'));
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getMyOrders(req.user._id, req.query);
  res.status(200).json(ApiResponse.ok(result, 'Orders fetched'));
});

export const getMyOrderByNumber = asyncHandler(async (req, res) => {
  const order = await orderService.getMyOrderByNumber(req.user._id, req.params.orderNumber);
  res.status(200).json(ApiResponse.ok(order, 'Order fetched'));
});

// Admin
export const getAllOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getAllOrders(req.query);
  res.status(200).json(ApiResponse.ok(result, 'All orders fetched'));
});

export const getById = asyncHandler(async (req, res) => {
  const order = await orderService.getById(req.params.id);
  res.status(200).json(ApiResponse.ok(order, 'Order fetched'));
});

export const updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateStatus(req.params.id, req.body, req.user._id);
  res.status(200).json(ApiResponse.ok(order, 'Order status updated'));
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(
    req.params.id, req.body.reason, 'customer', req.user._id
  );
  res.status(200).json(ApiResponse.ok(order, 'Order cancelled'));
});

export const adminCancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(
    req.params.id, req.body.reason, 'admin', req.user._id
  );
  res.status(200).json(ApiResponse.ok(order, 'Order cancelled by admin'));
});

export const refundOrder = asyncHandler(async (req, res) => {
  const result = await refundService.refundOrder(req.params.id, {
    amount: req.body.amount,
    reason: req.body.reason,
    source: 'manual',
    initiatedBy: req.user._id,
  });

  if (result.status === 'not_applicable') {
    throw ApiError.badRequest(
      "This order wasn't paid through Razorpay/Stripe — refund the customer manually"
    );
  }
  if (result.status === 'nothing_left') {
    throw ApiError.badRequest('Everything paid for this order has already been refunded');
  }
  if (result.status === 'conflict') {
    throw ApiError.conflict('Another refund for this order is in progress — refresh and check');
  }

  const order = await orderService.getById(req.params.id);
  const message = result.status === 'failed'
    ? `Refund failed: ${result.error}`
    : `Refund of ₹${result.amount} ${result.status === 'processed' ? 'processed' : 'initiated'}`;
  // A gateway failure is reported in the body (the order shows it too) — the
  // request itself worked, so the admin sees the message rather than a crash
  res.status(200).json(ApiResponse.ok({ order, refund: result }, message));
});

export const addNote = asyncHandler(async (req, res) => {
  const order = await orderService.addNote(req.params.id, req.body.note, req.user._id);
  res.status(200).json(ApiResponse.ok(order, 'Note added'));
});

export const addTrackingEvent = asyncHandler(async (req, res) => {
  const order = await orderService.addTrackingEvent(req.params.id, req.body, req.user._id);
  res.status(200).json(ApiResponse.ok(order, 'Tracking event added'));
});
