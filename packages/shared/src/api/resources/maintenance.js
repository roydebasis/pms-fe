// Paths: staff /maintenance-requests (full read/update) and renter subset.
export function createStaffMaintenanceResource(api) {
  return {
    list: (query) => api.get('/maintenance-requests', { query, withMeta: true }),
    create: (body) => api.post('/maintenance-requests', body),
    get: (id) => api.get(`/maintenance-requests/${id}`),
    update: (id, body) => api.put(`/maintenance-requests/${id}`, body),
    comment: (id, body) => api.post(`/maintenance-requests/${id}/comment`, body),
    comments: (id, query) => api.get(`/maintenance-requests/${id}/comments`, { query, withMeta: true }),
  }
}

export function createRenterMaintenanceResource(api) {
  return {
    list: (query) => api.get('/maintenance-requests', { query, withMeta: true }),
    create: (body) => api.post('/maintenance-requests', body),
    comment: (id, body) => api.post(`/maintenance-requests/${id}/comment`, body),
    comments: (id, query) => api.get(`/maintenance-requests/${id}/comments`, { query, withMeta: true }),
  }
}
