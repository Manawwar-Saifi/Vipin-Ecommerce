import api from './axios';

export const validateCouponApi = (code) => api.post('/coupons/validate', { code });
