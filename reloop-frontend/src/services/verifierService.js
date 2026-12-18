import api from './api.js';

export const verifierService = {
  overview: () => api.get('/verifier/overview').then((r) => r.data),
  listings: (status = 'FLAGGED', page = 0, size = 10) =>
    api.get('/verifier/listings', { params: { status, page, size } }).then((r) => r.data),
  reviewListing: (id, action, notes) =>
    api.patch(`/verifier/listings/${id}/review`, { action, notes }).then((r) => r.data),
  disputes: () => api.get('/verifier/disputes').then((r) => r.data),
  startReview: (id) => api.patch(`/verifier/disputes/${id}/start-review`).then((r) => r.data),
  resolve: (id, finalQuantity, resolutionNotes) =>
    api.patch(`/verifier/disputes/${id}/resolve`, { finalQuantity, resolutionNotes }).then((r) => r.data),
  exchanges: (status) => api.get('/verifier/exchanges', { params: status ? { status } : {} }).then((r) => r.data),
  verify: (id, approve, notes) => api.patch(`/verifier/exchanges/${id}/verify`, { approve, notes }).then((r) => r.data),
  history: () => api.get('/verifier/verifications').then((r) => r.data),
};
