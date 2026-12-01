import api from './axios';

export const getShippingMethodsApi = () => api.get('/shipping');
