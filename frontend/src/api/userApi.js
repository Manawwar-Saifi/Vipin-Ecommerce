import api from './axios';

export const getProfileApi = () => api.get('/users/me');
export const updateProfileApi = (data) => api.put('/users/me', data);
export const updateAvatarApi = (formData) => api.put('/users/me/avatar', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
export const deactivateAccountApi = () => api.delete('/users/me');

// Addresses
export const getAddressesApi = () => api.get('/users/me/addresses');
export const addAddressApi = (data) => api.post('/users/me/addresses', data);
export const updateAddressApi = (id, data) => api.put(`/users/me/addresses/${id}`, data);
export const deleteAddressApi = (id) => api.delete(`/users/me/addresses/${id}`);
export const setDefaultAddressApi = (id) => api.put(`/users/me/addresses/${id}/default`);
