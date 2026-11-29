// Paths: platform /plans and /support-grants (ability-gated, separate token).
export function createPlatformResource(api) {
  return {
    me: () => api.get('/me'),
    listPlans: (query) => api.get('/plans', { query, withMeta: true }),
    getPlan: (id) => api.get(`/plans/${id}`),
    createPlan: (body) => api.post('/plans', body),
    updatePlan: (id, body) => api.put(`/plans/${id}`, body),
    removePlan: (id) => api.delete(`/plans/${id}`),
    listSupportGrants: (query) => api.get('/support-grants', { query, withMeta: true }),
    getSupportGrant: (id) => api.get(`/support-grants/${id}`),
    createSupportGrant: (body) => api.post('/support-grants', body),
    revokeSupportGrant: (id) => api.post(`/support-grants/${id}/revoke`),
  }
}
