import api from './axios';

export const getProductReviewsApi = (productId, params) => api.get(`/reviews/product/${productId}`, { params });
export const createReviewApi = (data) => api.post('/reviews', data);
export const updateReviewApi = (id, data) => api.put(`/reviews/${id}`, data);
export const deleteReviewApi = (id) => api.delete(`/reviews/${id}`);
export const markHelpfulApi = (id) => api.post(`/reviews/${id}/helpful`);
export const getMyReviewsApi = () => api.get('/reviews/my');
