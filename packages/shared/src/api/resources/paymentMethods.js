// Paths: staff and renter /payment-methods (catalogue with gateway field).
export function createPaymentMethodsResource(api) {
  return {
    list: () => api.get('/payment-methods'),
  }
}
