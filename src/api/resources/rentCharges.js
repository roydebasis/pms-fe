// Paths: staff /rent-charges. There is no staff list endpoint in the pinned contract.
export function createRentChargesResource(api) {
  return {
    create: (body) => api.post('/rent-charges', body),
    resendInvoice: (chargeId) => api.post(`/rent-charges/${chargeId}/resend-invoice`),
  }
}
