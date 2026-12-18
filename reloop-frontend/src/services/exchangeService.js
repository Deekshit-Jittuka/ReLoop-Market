import api from './api.js';

export const exchangeService = {
  mine: () => api.get('/exchanges/mine').then((r) => r.data),
  get: (id) => api.get(`/exchanges/${id}`).then((r) => r.data),
  schedule: (id, data) => api.patch(`/exchanges/${id}/schedule`, data).then((r) => r.data),
  confirm: (id, actualQuantity) => api.post(`/exchanges/${id}/confirm`, { actualQuantity }).then((r) => r.data),
  reportProblem: (id, reason) => api.post(`/exchanges/${id}/dispute`, { reason }).then((r) => r.data),
};
