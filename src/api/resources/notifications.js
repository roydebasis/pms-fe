// Paths: staff and renter /notifications.
export function createNotificationsResource(api) {
  return {
    list: (query) => api.get('/notifications', { query, withMeta: true }),
    readAll: () => api.post('/notifications/read-all'),
    read: (id) => api.post(`/notifications/${id}/read`),
  }
}
