// Paths: renter /leases, /leases/{lease}/ledger, /leases/{lease}/documents.
export function createRenterLeasesResource(api) {
  return {
    list: (query) => api.get('/leases', { query, withMeta: true }),
    ledger: (leaseId) => api.get(`/leases/${leaseId}/ledger`),
    documents: (leaseId, query) => api.get(`/leases/${leaseId}/documents`, { query, withMeta: true }),
  }
}
