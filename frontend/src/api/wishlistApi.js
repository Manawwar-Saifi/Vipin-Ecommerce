import api from './axios';

export const getWishlistApi = () => api.get('/wishlist');
export const addToWishlistApi = (productId) => api.post('/wishlist/add', { product: productId });
export const removeFromWishlistApi = (productId) => api.delete(`/wishlist/${productId}`);
export const moveToCartApi = (productId) => api.post(`/wishlist/${productId}/move-to-cart`);
