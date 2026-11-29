// Paths: staff /users/{targetUser}/avatar + /organizations/{organization}/logo,
// renter /avatar, platform /me/avatar. Serve routes are signature-only.
export function createStaffAvatarsResource(api) {
  return {
    userAvatar: (userId) => api.get(`/users/${userId}/avatar`),
    uploadUserAvatar: (userId, formData) => api.post(`/users/${userId}/avatar`, formData),
    organizationLogo: (organizationId) => api.get(`/organizations/${organizationId}/logo`),
    uploadOrganizationLogo: (organizationId, formData) =>
      api.post(`/organizations/${organizationId}/logo`, formData),
  }
}

export function createRenterAvatarsResource(api) {
  return {
    avatar: () => api.get('/avatar'),
    uploadAvatar: (formData) => api.post('/avatar', formData),
  }
}

export function createPlatformAvatarsResource(api) {
  return {
    avatar: () => api.get('/me/avatar'),
    uploadAvatar: (formData) => api.post('/me/avatar', formData),
  }
}
