// Paths: staff /payments*, renter /payments*. Gateway selection is by method.
export function createStaffPaymentsResource(api) {
  return {
    list: (query) => api.get('/payments', { query, withMeta: true }),
    create: (body) => api.post('/payments', body),
    intent: (body) => api.post('/payments/intent', body),
    sslcommerzSession: (body) => api.post('/payments/sslcommerz/session', body),
    session: (sessionId) => api.get(`/payments/sslcommerz/sessions/${sessionId}`),
    getProof: (paymentId) => api.get(`/payments/${paymentId}/proof`),
    uploadProof: (paymentId, formData) => api.post(`/payments/${paymentId}/proof`, formData),
    refunds: (paymentId, query) =>
      api.get(`/payments/${paymentId}/refunds`, { query, withMeta: true }),
    createRefund: (paymentId, body) => api.post(`/payments/${paymentId}/refunds`, body),
    getRefund: (refundId) => api.get(`/payment-refunds/${refundId}`),
  }
}

export function createRenterPaymentsResource(api) {
  return {
    list: (query) => api.get('/payments', { query, withMeta: true }),
    sslcommerzSession: (body) => api.post('/payments/sslcommerz/session', body),
    getProof: (paymentId) => api.get(`/payments/${paymentId}/proof`),
    uploadProof: (paymentId, formData) => api.post(`/payments/${paymentId}/proof`, formData),
  }
}
