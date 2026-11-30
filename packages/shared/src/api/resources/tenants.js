// Paths: staff /organizations/{organization}/renters (the staff "tenants" view).
export function createTenantsResource(api) {
  return {
    list: (organizationId, query) =>
      api.get(`/organizations/${organizationId}/renters`, { query, withMeta: true }),
    create: (organizationId, body) =>
      api.post(`/organizations/${organizationId}/renters`, body),
    get: (organizationId, tenantId) =>
      api.get(`/organizations/${organizationId}/renters/${tenantId}`),
    update: (organizationId, tenantId, body) =>
      api.put(`/organizations/${organizationId}/renters/${tenantId}`, body),
    remove: (organizationId, tenantId) =>
      api.delete(`/organizations/${organizationId}/renters/${tenantId}`),
  }
}
