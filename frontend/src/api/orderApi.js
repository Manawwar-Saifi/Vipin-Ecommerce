import api from './axios';

export const placeOrderApi = (data) => api.post('/orders', data);
export const getMyOrdersApi = (params) => api.get('/orders/my', { params });
export const getMyOrderByNumberApi = (orderNumber) => api.get(`/orders/my/${orderNumber}`);
export const cancelOrderApi = (id, reason) => api.post(`/orders/${id}/cancel`, { reason });
