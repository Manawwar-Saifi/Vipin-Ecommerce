import api from './axios';

export const getPageBySlugApi = (slug) =>
  api.get(`/pages/${slug}`);

export const getPagesApi = () =>
  api.get('/pages');
