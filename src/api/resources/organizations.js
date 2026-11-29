// Staff path: activate the organization carried by the current token.
export function createStaffOrganizationsResource(api) {
  return {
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
