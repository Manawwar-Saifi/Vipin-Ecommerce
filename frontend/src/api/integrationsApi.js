import api from './axios';

export const listIntegrationsApi = () => api.get('/integrations');
export const getIntegrationApi = (providerId) => api.get(`/integrations/${providerId}`);
export const saveIntegrationApi = (providerId, payload) =>
  api.put(`/integrations/${providerId}`, payload);
export const testIntegrationApi = (providerId, creds = null) =>
  api.post(`/integrations/${providerId}/test`, creds ? { creds } : {});
