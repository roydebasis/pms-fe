// Paths: staff /auth/* (bearer login, no CSRF cookie).
export function createStaffAuthResource(api) {
  return {
    login: (body) => api.post('/auth/login', body),
    me: () => api.get('/auth/me'),
    logout: () => api.post('/auth/logout'),
    register: (body) => api.post('/auth/register', body),
    forgotPassword: (body) => api.post('/auth/forgot-password', body),
    resetPassword: (body) => api.post('/auth/reset-password', body),
  }
}

// Paths: renter /auth/* (throttled register, signed verification link, /me, logout).
export function createRenterAuthResource(api) {
  return {
    login: (body) => api.post('/auth/login', body),
    me: () => api.get('/auth/me'),
    logout: () => api.post('/auth/logout'),
    register: (body) => api.post('/auth/register', body),
    verifyTenant: (tenant, query) => api.get(`/auth/verify/${tenant}`, { query }),
  }
}

// Platform admin identity is separate from staff and renter.
export function createPlatformAuthResource(api) {
  return {
    login: (body) => api.post('/auth/login', body),
    logout: () => api.post('/auth/logout'),
  }
}
