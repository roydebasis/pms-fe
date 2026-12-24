// Paths: staff /users/{targetUser}/notification-preferences, renter /preferences.
export function createStaffPreferencesResource(api) {
  return {
    get: (userId) => api.get(`/users/${userId}/notification-preferences`),
    update: (userId, body) => api.put(`/users/${userId}/notification-preferences`, body),
  }
}

export function createRenterPreferencesResource(api) {
  return {
    get: () => api.get('/preferences'),
    update: (body) => api.put('/preferences', body),
  }
}
