import api from './axios';

export const loginApi = (data) => api.post('/auth/login', data);
export const registerApi = (data) => api.post('/auth/register', data);
export const logoutApi = () => api.post('/auth/logout');
export const getMeApi = () => api.get('/auth/me');
export const refreshTokenApi = () => api.post('/auth/refresh-token');
export const forgotPasswordApi = (email) => api.post('/auth/forgot-password', { email });
export const resetPasswordApi = (token, password) => api.post(`/auth/reset-password/${token}`, { password });
export const changePasswordApi = (data) => api.put('/auth/change-password', data);
export const verifyEmailApi = (token) => api.get(`/auth/verify-email/${token}`);
export const resendVerificationApi = (email) => api.post('/auth/resend-verification', { email });
