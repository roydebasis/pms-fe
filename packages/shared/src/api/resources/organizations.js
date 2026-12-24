// Staff paths: create/update organizations and activate the org on the token.
export function createStaffOrganizationsResource(api) {
  return {
    create: (body) => api.post('/organizations', body),
    update: (id, body) => api.put(`/organizations/${id}`, body),
    activate: (id) => api.post(`/organizations/${id}/activate`),
  }
}

// Platform paths: organization catalogue (separate token and abilities).
export function createPlatformOrganizationsResource(api) {
  return {
    list: (query) => api.get('/organizations', { query, withMeta: true }),
    get: (id) => api.get(`/organizations/${id}`),
  }
}
