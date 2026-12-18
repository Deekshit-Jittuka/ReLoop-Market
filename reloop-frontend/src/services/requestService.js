import api from './api.js';

export const requestService = {
  create: (data) => api.post('/requests', data).then((r) => r.data),
  mine: () => api.get('/requests/mine').then((r) => r.data),
  incoming: () => api.get('/requests/incoming').then((r) => r.data),
  get: (id) => api.get(`/requests/${id}`).then((r) => r.data),
  accept: (id) => api.patch(`/requests/${id}/accept`).then((r) => r.data),
  reject: (id) => api.patch(`/requests/${id}/reject`).then((r) => r.data),
  counter: (id, data) => api.patch(`/requests/${id}/counter`, data).then((r) => r.data),
  cancel: (id) => api.patch(`/requests/${id}/cancel`).then((r) => r.data),
  acceptCounter: (id) => api.patch(`/requests/${id}/counter/accept`).then((r) => r.data),
  rejectCounter: (id) => api.patch(`/requests/${id}/counter/reject`).then((r) => r.data),
};
