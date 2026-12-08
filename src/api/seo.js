import api from './client';

export const getSeoTemplates = (search = '') =>
  api.get(`/admin/seo/templates${search ? `?search=${encodeURIComponent(search)}` : ''}`);

export const createSeoTemplate = (data) =>
  api.post('/admin/seo/templates', data);

export const updateSeoTemplate = (id, data) =>
  api.put(`/admin/seo/templates/${id}`, data);

export const deleteSeoTemplate = (id) =>
  api.request(`/admin/seo/templates/${id}`, { method: 'DELETE' });

export const getSeoPages = () =>
  api.get('/admin/seo/pages');

export const saveSeoPage = (data) =>
  api.put('/admin/seo/pages', data);

export const resetSeoPage = (path) =>
  api.request('/admin/seo/pages', { method: 'DELETE', body: JSON.stringify({ path }) });

export const getGoogleAdsVerticals = (kind = '') =>
  api.get(`/admin/seo/google-ads-verticals${kind ? `?kind=${encodeURIComponent(kind)}` : ''}`);

export const createGoogleAdsVertical = (formData) =>
  api.request('/admin/seo/google-ads-verticals', { method: 'POST', body: formData });

export const updateGoogleAdsVertical = (id, formData) =>
  api.request(`/admin/seo/google-ads-verticals/${id}`, { method: 'PUT', body: formData });

export const deleteGoogleAdsVertical = (id) =>
  api.request(`/admin/seo/google-ads-verticals/${id}`, { method: 'DELETE' });
