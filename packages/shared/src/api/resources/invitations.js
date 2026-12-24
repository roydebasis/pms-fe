// Paths: staff /renter-invitations and renter /invitations.
export function createStaffInvitationsResource(api) {
  return {
    list: (query) => api.get('/renter-invitations', { query, withMeta: true }),
    create: (body) => api.post('/renter-invitations', body),
    resend: (id) => api.post(`/renter-invitations/${id}/resend`),
    cancel: (id) => api.post(`/renter-invitations/${id}/cancel`),
  }
}

// Accept requires {token, consent:true}.
export function createRenterInvitationsResource(api) {
  return {
    list: (query) => api.get('/invitations', { query, withMeta: true }),
    get: (id) => api.get(`/invitations/${id}`),
    accept: (id, body) => api.post(`/invitations/${id}/accept`, body),
    decline: (id, body) => api.post(`/invitations/${id}/decline`, body),
  }
}
