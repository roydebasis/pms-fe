// Paths: staff and renter document endpoints. Serve URLs come from the
// metadata/download responses; open them through src/api/signedUrl.js.

export function createStaffDocumentsResource(api) {
  return {
    categories: () => api.get('/document-categories'),
    leaseDocuments: (leaseId, query) =>
      api.get(`/leases/${leaseId}/documents`, { query, withMeta: true }),
    uploadLeaseDocument: (leaseId, formData) =>
      api.post(`/leases/${leaseId}/documents`, formData),
    downloadLeaseDocument: (leaseId, documentId) =>
      api.get(`/leases/${leaseId}/documents/${documentId}/download`),
    leaseChecklist: (leaseId) => api.get(`/leases/${leaseId}/document-checklist`),
    propertyDocuments: (propertyId, query) =>
      api.get(`/properties/${propertyId}/documents`, { query, withMeta: true }),
    uploadPropertyDocument: (propertyId, formData) =>
      api.post(`/properties/${propertyId}/documents`, formData),
    downloadPropertyDocument: (propertyId, documentId) =>
      api.get(`/properties/${propertyId}/documents/${documentId}/download`),
    tenantDocuments: (organizationId, renterId, query) =>
      api.get(`/organizations/${organizationId}/renters/${renterId}/documents`, {
        query,
        withMeta: true,
      }),
    uploadTenantDocument: (organizationId, renterId, formData) =>
      api.post(`/organizations/${organizationId}/renters/${renterId}/documents`, formData),
    downloadTenantDocument: (organizationId, renterId, documentId) =>
      api.get(
        `/organizations/${organizationId}/renters/${renterId}/documents/${documentId}/download`,
      ),
  }
}

// Renter surface: the server hides `staff_only` document types.
export function createRenterDocumentsResource(api) {
  return {
    leaseDocuments: (leaseId, query) =>
      api.get(`/leases/${leaseId}/documents`, { query, withMeta: true }),
    download: (documentId) => api.get(`/documents/${documentId}/download`),
    tenantDocuments: (query) => api.get('/documents/tenant', { query, withMeta: true }),
    propertyDocuments: (propertyId, query) =>
      api.get(`/properties/${propertyId}/documents`, { query, withMeta: true }),
    scopedDownload: (documentId) => api.get(`/scoped-documents/${documentId}/download`),
  }
}
