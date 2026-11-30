// Paths: staff /roles and /roles/available-permissions.
export function createRolesResource(api) {
  return {
    list: (query) => api.get('/roles', { query, withMeta: true }),
    create: (body) => api.post('/roles', body),
    availablePermissions: () => api.get('/roles/available-permissions'),
    update: (id, body) => api.put(`/roles/${id}`, body),
    remove: (id) => api.delete(`/roles/${id}`),
  }
}
