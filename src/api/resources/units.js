// Paths: staff /units/{unit} and /units/vacant.
export function createUnitsResource(api) {
  return {
    get: (id) => api.get(`/units/${id}`),
    update: (id, body) => api.put(`/units/${id}`, body),
    remove: (id) => api.delete(`/units/${id}`),
    vacant: (query) => api.get('/units/vacant', { query, withMeta: true }),
  }
}
