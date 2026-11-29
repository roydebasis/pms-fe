// Paths: staff F-32 occupant identity document. One slot per occupant.
export function createIdentityDocumentsResource(api) {
  return {
    get: (leaseId, occupantId) =>
      api.get(`/leases/${leaseId}/occupants/${occupantId}/identity-document`),
    upload: (leaseId, occupantId, formData) =>
      api.post(`/leases/${leaseId}/occupants/${occupantId}/identity-document`, formData),
  }
}
