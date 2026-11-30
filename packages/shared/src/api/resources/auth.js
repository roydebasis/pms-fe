// Paths: staff /auth/* (bearer login, no CSRF cookie).
export function createStaffAuthResource(api) {
  return {
    login: (body) => api.post('/auth/login', body),
    logout: () => api.post('/auth/logout'),
    register: (body) => api.post('/auth/register', body),
    forgotPassword: (body) => api.post('/auth/forgot-password', body),
    resetPassword: (body) => api.post('/auth/reset-password', body),
  }
}

// Paths: renter /auth/* (throttled register, signed verification link).
export function createRenterAuthResource(api) {
  return {
    register: (body) => api.post('/auth/register', body),
    verifyTenant: (tenant, query) => api.get(`/auth/verify/${tenant}`, { query }),
  }
}
