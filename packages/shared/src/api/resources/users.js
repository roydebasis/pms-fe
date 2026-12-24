// Paths: staff /users, /users/{targetUser}/role and /users/{targetUser}/status.
export function createUsersResource(api) {
  return {
    list: (query) => api.get('/users', { query, withMeta: true }),
    create: (body) => api.post('/users', body),
    get: (id) => api.get(`/users/${id}`),
    update: (id, body) => api.put(`/users/${id}`, body),
    patch: (id, body) => api.patch(`/users/${id}`, body),
    remove: (id) => api.delete(`/users/${id}`),
    setRole: (id, body) => api.post(`/users/${id}/role`, body),
    setStatus: (id, status) => api.patch(`/users/${id}/status`, { status }),
  }
}
