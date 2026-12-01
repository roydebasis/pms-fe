// Paths: renter /invitations (the staff-side /renter-invitations anomaly is
// intentionally not exposed). Accept requires {token, consent:true}.
export function createRenterInvitationsResource(api) {
  return {
    list: (query) => api.get('/invitations', { query, withMeta: true }),
    get: (id) => api.get(`/invitations/${id}`),
    accept: (id, body) => api.post(`/invitations/${id}/accept`, body),
    decline: (id, body) => api.post(`/invitations/${id}/decline`, body),
  }
}
