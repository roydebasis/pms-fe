// Paths: staff /personal-access-tokens (list, create, revoke).
export function createPersonalAccessTokensResource(api) {
  return {
    list: (query) => api.get('/personal-access-tokens', { query, withMeta: true }),
    create: (body) => api.post('/personal-access-tokens', body),
    remove: (id) => api.delete(`/personal-access-tokens/${id}`),
  }
}
