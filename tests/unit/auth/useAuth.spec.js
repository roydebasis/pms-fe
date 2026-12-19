import { beforeEach, describe, expect, it, vi } from 'vitest'

const auth = {
  login: vi.fn(),
  me: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
}

vi.mock('@zoniq/shared/api', () => ({ staffResources: { auth } }))

const {
  activeOrganizationId,
  clearSession,
  currentUser,
  hydrateSessionFromApi,
  isAuthenticated,
  login,
  logout,
  organizations,
  register,
} = await import('@/composables/useAuth')
const { getToken, handleUnauthenticated, setToken } = await import('@zoniq/shared/api/token')
const { ApiError } = await import('@zoniq/shared/api/errors')

const session = {
  user: { id: 3, email: 'alex@example.com' },
  organizations: '[{"id":1,"name":"Acme"}]',
  active_organization_id: 1,
  token: 'staff-token',
  token_type: 'Bearer',
}

beforeEach(() => {
  clearSession()
  vi.clearAllMocks()
})

describe('useAuth', () => {
  it('stores the staff token and derives auth state after login', async () => {
    auth.login.mockResolvedValue(session)
    await login({ email: 'alex@example.com', password: 'secret' })

    expect(auth.login).toHaveBeenCalledWith({ email: 'alex@example.com', password: 'secret' })
    expect(getToken('staff')).toBe('staff-token')
    expect(isAuthenticated.value).toBe(true)
    expect(currentUser.value).toEqual(session.user)
    expect(organizations.value).toEqual([{ id: 1, name: 'Acme' }])
    expect(activeOrganizationId.value).toBe(1)
  })

  it('re-hydrates name and organizations from GET /auth/me', async () => {
    setToken('staff', 'stored-token')
    auth.me.mockResolvedValue({
      id: 3, name: 'Alex Morgan', email: 'alex@example.com', phone: null,
      active_organization_id: 2,
      organizations: [{ id: 2, name: 'Harbor' }],
      roles: [{ id: 1, name: 'org_admin' }],
      permissions: [],
    })

    await hydrateSessionFromApi()

    expect(auth.me).toHaveBeenCalledOnce()
    expect(getToken('staff')).toBe('stored-token')
    expect(currentUser.value).toMatchObject({ id: 3, name: 'Alex Morgan', email: 'alex@example.com' })
    expect(organizations.value).toEqual([{ id: 2, name: 'Harbor' }])
    expect(activeOrganizationId.value).toBe(2)
    expect(isAuthenticated.value).toBe(true)
  })

  it('does not call /auth/me without a stored token', async () => {
    await hydrateSessionFromApi()
    expect(auth.me).not.toHaveBeenCalled()
  })

  it('stores the token returned by registration', async () => {
    auth.register.mockResolvedValue(session)
    await register({ owner_name: 'Alex' })
    expect(auth.register).toHaveBeenCalledWith({ owner_name: 'Alex' })
    expect(isAuthenticated.value).toBe(true)
  })

  it('surfaces ApiError without creating a session', async () => {
    auth.login.mockRejectedValue(new ApiError({ error_code: 'INVALID_CREDENTIALS' }))
    await expect(login({ email: 'a', password: 'b' })).rejects.toMatchObject({
      error_code: 'INVALID_CREDENTIALS',
      i18nKey: 'errors.INVALID_CREDENTIALS',
    })
    expect(isAuthenticated.value).toBe(false)
    expect(getToken('staff')).toBeNull()
  })

  it('calls logout then clears every surface token', async () => {
    setToken('staff', 's')
    setToken('renter', 'r')
    auth.logout.mockResolvedValue({})
    await logout()

    expect(auth.logout).toHaveBeenCalledOnce()
    expect(getToken('staff')).toBeNull()
    expect(getToken('renter')).toBeNull()
    expect(isAuthenticated.value).toBe(false)
  })

  it('clears locally even when logout fails', async () => {
    setToken('staff', 's')
    auth.logout.mockRejectedValue(new Error('offline'))
    await expect(logout()).rejects.toThrow('offline')
    expect(isAuthenticated.value).toBe(false)
    expect(getToken('staff')).toBeNull()
  })

  it('clears the session when any client reports 401', async () => {
    setToken('staff', 's')
    setToken('platform', 'p')
    handleUnauthenticated()
    expect(getToken('staff')).toBeNull()
    expect(getToken('platform')).toBeNull()
    expect(isAuthenticated.value).toBe(false)
  })
})
