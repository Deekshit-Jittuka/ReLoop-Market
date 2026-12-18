import api from './api.js';

export const dashboardService = {
  summary: () => api.get('/dashboard/summary').then((r) => r.data),
  circularity: () => api.get('/reports/circularity').then((r) => r.data),
  notifications: () => api.get('/notifications').then((r) => r.data),
  unreadCount: () => api.get('/notifications/unread-count').then((r) => r.data.count),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};
