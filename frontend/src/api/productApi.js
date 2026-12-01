import api from './axios';

export const getProductsApi = (params) => api.get('/products', { params });
export const getProductBySlugApi = (slug) => api.get(`/products/slug/${slug}`);
export const getProductByIdApi = (id) => api.get(`/products/${id}`);
export const getFeaturedApi = (limit = 8) => api.get('/products/featured', { params: { limit } });
export const getNewArrivalsApi = (limit = 8) => api.get('/products/new-arrivals', { params: { limit } });
export const getDealsApi = (limit = 8) => api.get('/products/deals', { params: { limit } });
export const getRelatedApi = (id, limit = 4) => api.get(`/products/${id}/related`, { params: { limit } });
export const getCategoriesApi = () => api.get('/categories/tree');
export const getBrandsApi = () => api.get('/brands');

export const getSearchSuggestionsApi = (q, limit = 8) =>
  api.get('/products/suggestions', { params: { q, limit } });
