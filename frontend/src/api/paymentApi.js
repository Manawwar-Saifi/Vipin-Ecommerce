import api from './axios';

export const createPaymentIntentApi = (orderId) =>
  api.post('/payments/create-intent', { orderId });

export const confirmPaymentApi = (payload) =>
  api.post('/payments/confirm', payload);

export const getPaymentByOrderApi = (orderId) =>
  api.get(`/payments/order/${orderId}`);

// ── COD Advance ───────────────────────────────────────────────────────
export const createCODAdvanceIntentApi = (orderId) =>
  api.post('/payments/cod-advance/create-intent', { orderId });

export const confirmCODAdvanceApi = (payload) =>
  api.post('/payments/cod-advance/confirm', payload);
