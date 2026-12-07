import api from './axios';

// ── Analytics ───────────────────────────────────────────────────────
export const getOverviewApi = (params) => api.get('/analytics/overview', { params });
export const getSalesApi = (params) => api.get('/analytics/sales', { params });
export const getOrderStatusApi = (params) => api.get('/analytics/orders', { params });
export const getTopProductsApi = (params) => api.get('/analytics/top-products', { params });
export const getTopCategoriesApi = (params) => api.get('/analytics/top-categories', { params });
export const getCustomerGrowthApi = (params) => api.get('/analytics/customers', { params });
export const getRevenueByPaymentApi = (params) => api.get('/analytics/revenue-by-payment', { params });

// ── Admin Products ──────────────────────────────────────────────────
export const getAllProductsApi = (params) => api.get('/products/admin/all', { params });
export const getProductByIdApi = (id) => api.get(`/products/${id}`);
export const createProductApi = (data) => api.post('/products', data);
export const updateProductApi = (id, data) => api.put(`/products/${id}`, data);
export const deleteProductApi = (id) => api.delete(`/products/${id}`);

// ── Admin Orders ────────────────────────────────────────────────────
export const getAllOrdersApi = (params) => api.get('/orders', { params });
export const getOrderApi = (id) => api.get(`/orders/${id}`);
export const updateOrderStatusApi = (id, data) => api.put(`/orders/${id}/status`, data);
export const refundOrderApi = (id, data) => api.post(`/orders/${id}/refund`, data);

// ── Admin Users ─────────────────────────────────────────────────────
export const getCustomersApi = (params) => api.get('/users/customers', { params });
export const getStaffApi = (params) => api.get('/users/staff', { params });
export const createStaffApi = (data) => api.post('/users/staff', data);
export const updateStaffPermissionsApi = (id, perms) => api.put(`/users/staff/${id}/permissions`, { permissions: perms });

// ── Admin Coupons ───────────────────────────────────────────────────
export const getCouponsApi = (params) => api.get('/coupons', { params });
export const createCouponApi = (data) => api.post('/coupons', data);
export const updateCouponApi = (id, data) => api.put(`/coupons/${id}`, data);
export const deleteCouponApi = (id) => api.delete(`/coupons/${id}`);

// ── Admin Categories ────────────────────────────────────────────────
export const getCategoryTreeApi = () => api.get('/categories/tree');
export const getAllCategoriesApi = (params) => api.get('/categories', { params });
export const createCategoryApi = (data) => api.post('/categories', data);
export const updateCategoryApi = (id, data) => api.put(`/categories/${id}`, data);
export const deleteCategoryApi = (id) => api.delete(`/categories/${id}`);

// ── Admin Banners ───────────────────────────────────────────────────
export const getAllBannersApi = () => api.get('/banners/all');
export const createBannerApi = (data) => api.post('/banners', data);
export const updateBannerApi = (id, data) => api.put(`/banners/${id}`, data);
export const deleteBannerApi = (id) => api.delete(`/banners/${id}`);

// ── Admin Pages ─────────────────────────────────────────────────────
export const getAllPagesApi = () => api.get('/pages/all');
export const createPageApi = (data) => api.post('/pages', data);
export const updatePageApi = (id, data) => api.put(`/pages/${id}`, data);
export const deletePageApi = (id) => api.delete(`/pages/${id}`);

// ── Admin Settings ──────────────────────────────────────────────────
export const getSettingsApi = () => api.get('/settings');
export const updateSettingsApi = (data) => api.put('/settings', data);

// ── Brands ──────────────────────────────────────────────────────────
export const getBrandsApi = (params) => api.get('/brands', { params });
export const createBrandApi = (data) => api.post('/brands', data);
export const updateBrandApi = (id, data) => api.put(`/brands/${id}`, data);
export const deleteBrandApi = (id) => api.delete(`/brands/${id}`);

// ── Tags ────────────────────────────────────────────────────────────
export const getTagsApi = (params) => api.get('/tags', { params });
export const createTagApi = (data) => api.post('/tags', data);
export const updateTagApi = (id, data) => api.put(`/tags/${id}`, data);
export const deleteTagApi = (id) => api.delete(`/tags/${id}`);

// ── Collections ─────────────────────────────────────────────────────
// Admin list (includes inactive) lives at /all
export const getCollectionsApi = (params) => api.get('/collections/all', { params });
export const createCollectionApi = (data) => api.post('/collections', data);
export const updateCollectionApi = (id, data) => api.put(`/collections/${id}`, data);
export const deleteCollectionApi = (id) => api.delete(`/collections/${id}`);

// ── Shipping ─────────────────────────────────────────────────────────
export const getShippingMethodsAdminApi = (params) => api.get('/shipping/all', { params });
export const createShippingMethodApi = (data) => api.post('/shipping', data);
export const updateShippingMethodApi = (id, data) => api.put(`/shipping/${id}`, data);
export const deleteShippingMethodApi = (id) => api.delete(`/shipping/${id}`);

// ── Tax ──────────────────────────────────────────────────────────────
export const getTaxRatesApi = (params) => api.get('/tax', { params });
export const createTaxRateApi = (data) => api.post('/tax', data);
export const updateTaxRateApi = (id, data) => api.put(`/tax/${id}`, data);
export const deleteTaxRateApi = (id) => api.delete(`/tax/${id}`);

// ── Reviews (moderation) ─────────────────────────────────────────────
export const getAdminReviewsApi = (params) => api.get('/reviews/admin/all', { params });
export const moderateReviewApi = (id, data) => api.put(`/reviews/${id}/moderate`, data);
export const deleteReviewApi = (id) => api.delete(`/reviews/${id}/admin`);

// ── Returns ──────────────────────────────────────────────────────────
export const getAdminReturnsApi = (params) => api.get('/returns', { params });
export const updateReturnStatusApi = (id, data) => api.put(`/returns/${id}/status`, data);

// ── Vendors ──────────────────────────────────────────────────────────
export const getAdminVendorsApi = (params) => api.get('/vendors', { params });
// Backend: PUT /vendors/:id { status } (reason is not stored by the API)
export const approveVendorApi = (id) => api.put(`/vendors/${id}`, { status: 'approved' });
export const rejectVendorApi = (id) => api.put(`/vendors/${id}`, { status: 'rejected' });

// ── Activity Log ──────────────────────────────────────────────────────
export const getActivityLogsApi = (params) => api.get('/activity-log', { params });

// ── Reports & CSV Exports ─────────────────────────────────────────────
export const generateReportApi = (payload) => api.post('/reports/generate', payload);
export const getReportsApi = (params) => api.get('/reports', { params });
export const getReportApi = (id) => api.get(`/reports/${id}`);
export const downloadReportApi = (id) => api.get(`/reports/${id}/download`, { responseType: 'blob' });
