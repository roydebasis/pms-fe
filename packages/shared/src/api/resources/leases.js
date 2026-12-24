// Paths: staff /leases plus nested occupants and guarantors.
export function createLeasesResource(api) {
  return {
    list: (query) => api.get('/leases', { query, withMeta: true }),
    create: (body) => api.post('/leases', body),
    get: (id) => api.get(`/leases/${id}`),
    rentRevisions: (leaseId, query) => api.get(`/leases/${leaseId}/rent-revisions`, { query, withMeta: true }),
    update: (id, body) => api.put(`/leases/${id}`, body),
    remove: (id) => api.delete(`/leases/${id}`),
    terminate: (id, body) => api.post(`/leases/${id}/terminate`, body),

    listOccupants: (leaseId, query) =>
      api.get(`/leases/${leaseId}/occupants`, { query, withMeta: true }),
    createOccupant: (leaseId, body) => api.post(`/leases/${leaseId}/occupants`, body),
    getOccupant: (leaseId, occupantId) => api.get(`/leases/${leaseId}/occupants/${occupantId}`),
    updateOccupant: (leaseId, occupantId, body) =>
      api.put(`/leases/${leaseId}/occupants/${occupantId}`, body),
    removeOccupant: (leaseId, occupantId) =>
      api.delete(`/leases/${leaseId}/occupants/${occupantId}`),
    occupantDocument: (leaseId, occupantId) =>
      api.get(`/leases/${leaseId}/occupants/${occupantId}/document`),
    uploadOccupantDocument: (leaseId, occupantId, formData) =>
      api.post(`/leases/${leaseId}/occupants/${occupantId}/document`, formData),

    listGuarantors: (leaseId, query) =>
      api.get(`/leases/${leaseId}/guarantors`, { query, withMeta: true }),
    createGuarantor: (leaseId, body) => api.post(`/leases/${leaseId}/guarantors`, body),
    getGuarantor: (leaseId, guarantorId) =>
      api.get(`/leases/${leaseId}/guarantors/${guarantorId}`),
    updateGuarantor: (leaseId, guarantorId, body) =>
      api.put(`/leases/${leaseId}/guarantors/${guarantorId}`, body),
    removeGuarantor: (leaseId, guarantorId) =>
      api.delete(`/leases/${leaseId}/guarantors/${guarantorId}`),
  }
}
