import api from './axios';

export const getCartApi = () => api.get('/cart');
export const addToCartApi = (data) => api.post('/cart/add', data);
export const updateQuantityApi = (itemId, quantity) => api.put(`/cart/items/${itemId}`, { quantity });
export const removeItemApi = (itemId) => api.delete(`/cart/items/${itemId}`);
export const clearCartApi = () => api.delete('/cart/clear');
export const mergeCartApi = (items) => api.post('/cart/merge', { items });
export const validateCartApi = () => api.post('/cart/validate');
