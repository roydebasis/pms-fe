// Paths: staff /rent-increment-proposals.
export function createProposalsResource(api) {
  return {
    list: (query) => api.get('/rent-increment-proposals', { query, withMeta: true }),
    approve: (id) => api.post(`/rent-increment-proposals/${id}/approve`),
    reject: (id) => api.post(`/rent-increment-proposals/${id}/reject`),
  }
}
