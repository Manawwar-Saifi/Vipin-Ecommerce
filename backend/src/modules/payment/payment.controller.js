import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import * as paymentService from './payment.service.js';

export const createPaymentIntent = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentIntent(req.body.orderId, req.user._id);
  res.status(200).json(ApiResponse.ok(result, 'Payment intent created'));
});

export const confirmPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.confirmPayment(req.body, req.user._id);
  res.status(200).json(ApiResponse.ok(result, 'Payment confirmed'));
});

export const getByOrder = asyncHandler(async (req, res) => {
  const payment = await paymentService.getByOrder(req.params.id);
  res.status(200).json(ApiResponse.ok(payment, 'Payment fetched'));
});

// ── COD Advance ───────────────────────────────────────────────────────
export const createCODAdvanceIntent = asyncHandler(async (req, res) => {
  const result = await paymentService.createCODAdvanceIntent(req.body.orderId, req.user._id);
  res.status(200).json(ApiResponse.ok(result, 'COD advance intent created'));
});

export const confirmCODAdvance = asyncHandler(async (req, res) => {
  const result = await paymentService.confirmCODAdvance(req.body, req.user._id);
  res.status(200).json(ApiResponse.ok(result, 'COD advance confirmed'));
});

// ── Webhooks ────────────────────────────────────────────────────────
// These bypass the auth/json middleware — see app.js for raw-body mounting.

export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const result = await paymentService.handleRazorpayWebhook(req.body, signature);
  res.status(200).json(result);
});

export const handleStripeWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['stripe-signature'];
  const result = await paymentService.handleStripeWebhook(req.body, signature);
  res.status(200).json(result);
});
