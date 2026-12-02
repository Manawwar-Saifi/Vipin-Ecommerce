import api from './axios';

export const getPageBySlugApi = (slug) =>
  api.get(`/pages/slug/${encodeURIComponent(slug)}`);

export const getPagesApi = () =>
  api.get('/pages');
