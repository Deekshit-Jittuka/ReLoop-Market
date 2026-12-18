import api from './api.js';

/** The backend expects a multipart request: a JSON part named "data" plus files named "images". */
function toFormData(data, files = []) {
  const form = new FormData();
  form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  files.forEach((file) => form.append('images', file));
  return form;
}

export const materialService = {
  // Public
  browse: (params) => api.get('/public/materials', { params }).then((r) => r.data),
  details: (id) => api.get(`/public/materials/${id}`).then((r) => r.data),
  featured: () => api.get('/public/materials/featured').then((r) => r.data),
  stats: () => api.get('/public/stats').then((r) => r.data),
  categories: () => api.get('/categories').then((r) => r.data),

  // Supplier
  mine: (page = 0, size = 10) => api.get('/listings/mine', { params: { page, size } }).then((r) => r.data),
  managed: (id) => api.get(`/listings/${id}`).then((r) => r.data),
  create: (data, files) => api.post('/listings', toFormData(data, files)).then((r) => r.data),
  update: (id, data, files) => api.put(`/listings/${id}`, toFormData(data, files)).then((r) => r.data),
  remove: (id) => api.delete(`/listings/${id}`).then((r) => r.data),
  setAvailability: (id, available) =>
    api.patch(`/listings/${id}/availability`, null, { params: { available } }).then((r) => r.data),
};
