// Paths: staff and renter /audit-events (append-only, redacted).
export function createAuditEventsResource(api) {
  return {
    list: (query) => api.get('/audit-events', { query, withMeta: true }),
  }
}
