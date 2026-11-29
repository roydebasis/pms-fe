// Paths: staff /properties and nested /properties/{property}/units.
export function createPropertiesResource(api) {
  return {
    list: (query) => api.get('/properties', { query, withMeta: true }),
    create: (body) => api.post('/properties', body),
    get: (id) => api.get(`/properties/${id}`),
    update: (id, body) => api.put(`/properties/${id}`, body),
    remove: (id) => api.delete(`/properties/${id}`),
    listUnits: (propertyId, query) =>
      api.get(`/properties/${propertyId}/units`, { query, withMeta: true }),
    createUnit: (propertyId, body) => api.post(`/properties/${propertyId}/units`, body),
  }
}
