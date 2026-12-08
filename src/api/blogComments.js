import api from './client';

export const getBlogComments = (params) =>
  api.get(`/admin/blog/comments?${params.toString()}`);

export const deleteBlogComment = (id) =>
  api.request(`/admin/blog/comments/${id}`, { method: 'DELETE' });
