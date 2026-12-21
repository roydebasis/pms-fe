// Paths: staff /rent-charges (list + create + resend invoice).
export function createRentChargesResource(api) {
  return {
    list: (query) => api.get('/rent-charges', { query, withMeta: true }),
    create: (body) => api.post('/rent-charges', body),
    resendInvoice: (chargeId) => api.post(`/rent-charges/${chargeId}/resend-invoice`),
  }
}
