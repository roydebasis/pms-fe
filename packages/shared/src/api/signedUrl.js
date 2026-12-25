// Signed serve URLs expire after 10 minutes and must never be cached or stored.
// They carry no bearer token: the signature (and actor id) is in the URL itself.

export function needsFreshLink(error) {
  return error?.status === 403 || error?.status === 404
}

// Signed serve URLs expire after 10 minutes. Verify the link before opening it;
// on 403/404 (tampered, expired or revoked) ask the caller for a fresh link once
// and retry. Signed routes are under api/* and allow the SPA origin via CORS.
export async function openFreshSignedUrl(
  url,
  refresh,
  windowImpl = globalThis.window,
  fetchImpl = globalThis.fetch,
) {
  if (!url) return false
  let current = url
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetchImpl(current, { cache: 'no-store' })
      if (response.ok) return openSignedUrl(current, windowImpl)
      if (!needsFreshLink({ status: response.status }) || attempt > 0 || !refresh) return false
    } catch {
      return false
    }
    current = await refresh()
    if (!current) return false
  }
  return false
}

export function openSignedUrl(url, windowImpl = globalThis.window) {
  if (!url) return false
  windowImpl?.open(url, '_blank', 'noopener')
  return true
}

export function downloadSignedUrl(url, filename, windowImpl = globalThis.window) {
  if (!url || !windowImpl?.document) return false
  const anchor = windowImpl.document.createElement('a')
  anchor.href = url
  if (filename) anchor.download = filename
  windowImpl.document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  return true
}

// Serve path templates from the pinned specs — used when a metadata endpoint
// returns only ids and the UI must request a fresh signed URL.
export const servePaths = {
  occupantIdentity: (occupantId) => `/occupant-identity-documents/${occupantId}/serve`,
  leaseDocument: (documentId) => `/lease-documents/${documentId}/serve`,
  userAvatar: (userId) => `/user-avatars/${userId}/serve`,
  organizationLogo: (organizationId) => `/organization-logos/${organizationId}/serve`,
  expenseReceipt: (expenseId) => `/expenses/${expenseId}/receipt/serve`,
  paymentProof: (proofId) => `/payment-proofs/${proofId}/serve`,
  propertyDocument: (documentId) => `/property-documents/${documentId}/serve`,
  tenantDocument: (documentId) => `/tenant-documents/${documentId}/serve`,
  renterAvatar: (tenantId) => `/avatars/${tenantId}/serve`,
  renterDocument: (documentId) => `/documents/${documentId}/serve`,
  renterScopedDocument: (documentId) => `/scoped-documents/${documentId}/serve`,
  platformAvatar: (adminId) => `/avatars/${adminId}/serve`,
}
