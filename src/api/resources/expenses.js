// Paths: staff /expenses and private receipt upload/serve.
export function createExpensesResource(api) {
  return {
    list: (query) => api.get('/expenses', { query, withMeta: true }),
    create: (body) => api.post('/expenses', body),
    get: (id) => api.get(`/expenses/${id}`),
    update: (id, body) => api.put(`/expenses/${id}`, body),
    remove: (id) => api.delete(`/expenses/${id}`),
    getReceipt: (id) => api.get(`/expenses/${id}/receipt`),
    uploadReceipt: (id, formData) => api.post(`/expenses/${id}/receipt`, formData),
  }
}
