import { beforeEach, describe, expect, it, vi } from 'vitest'

const login = { renter: vi.fn(), platform: vi.fn() }
const me = vi.fn()
const logout = { renter: vi.fn(), platform: vi.fn() }
const register = vi.fn()

vi.mock('@zoniq/shared/api', () => ({
  renterResources: { auth: { login: login.renter, me, logout: logout.renter, register } },
  platformResources: { auth: { login: login.platform, logout: logout.platform } },
}))

const renterAuth = await import('@renter/composables/useAuth')
const platformAuth = await import('@platform/composables/useAuth')

beforeEach(() => {
  vi.clearAllMocks()
  renterAuth.clearSession()
  platformAuth.clearSession()
  me.mockResolvedValue({ tenant: { id: 4, name: 'Alex', email: 'a@b.com' }, organizations: [] })
  logout.renter.mockResolvedValue({})
  logout.platform.mockResolvedValue({})
})

describe('renter auth', () => {
  it('stores the renter token and tenant from login', async () => {
    login.renter.mockResolvedValue({ tenant: { id: 4, email: 'a@b.com' }, token: 'renter-token', token_type: 'Bearer' })
    await renterAuth.login({ email: 'a@b.com', password: 'secret' })
    expect(login.renter).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret' })
    expect(renterAuth.isAuthenticated.value).toBe(true)
    expect(renterAuth.currentTenant.value.id).toBe(4)
  })

  it('captures the verification URL from registration', async () => {
    register.mockResolvedValue({
      tenant: { id: 5, email: 'b@c.com' },
      token: 'r2',
      token_type: 'Bearer',
      verification_url: 'http://zoniq.test/verify?signature=x',
    })
    await renterAuth.register({ token: 'invite', name: 'B', email: 'b@c.com', password: 'secret', password_confirmation: 'secret' })
    expect(renterAuth.verificationUrl.value).toContain('signature')
  })

  it('re-hydrates the tenant from GET /auth/me and revokes the token on logout', async () => {
    login.renter.mockResolvedValue({ tenant: { id: 4, email: 'a@b.com' }, token: 'renter-token' })
    await renterAuth.login({ email: 'a@b.com', password: 'secret' })
    renterAuth.currentTenant.value = null

    const data = await renterAuth.hydrateSessionFromApi()
    expect(me).toHaveBeenCalledOnce()
    expect(data.tenant.name).toBe('Alex')
    expect(renterAuth.currentTenant.value.name).toBe('Alex')

    await renterAuth.logout()
    expect(logout.renter).toHaveBeenCalledOnce()
    expect(renterAuth.isAuthenticated.value).toBe(false)
    expect(renterAuth.currentTenant.value).toBe(null)
  })

  it('clears locally even when renter logout fails', async () => {
    logout.renter.mockRejectedValue(new Error('offline'))
    await renterAuth.login({ email: 'a@b.com', password: 'secret' })
    await expect(renterAuth.logout()).rejects.toThrow('offline')
    expect(renterAuth.isAuthenticated.value).toBe(false)
  })
})

describe('platform auth', () => {
  it('stores the platform token, admin and abilities', async () => {
    login.platform.mockResolvedValue({
      admin: { id: 1, name: 'Admin', email: 'admin@zoniq.test', role: 'admin' },
      abilities: ['platform.plans.manage'],
      token: 'platform-token',
      token_type: 'Bearer',
    })
    await platformAuth.login({ email: 'admin@zoniq.test', password: 'secret' })
    expect(platformAuth.isAuthenticated.value).toBe(true)
    expect(platformAuth.can('platform.plans.manage')).toBe(true)
    expect(platformAuth.can('platform.plans.view')).toBe(false)
  })

  it('calls POST /auth/logout and clears only the platform session', async () => {
    await platformAuth.login({ email: 'admin@zoniq.test', password: 'secret' })
    await platformAuth.logout()
    expect(logout.platform).toHaveBeenCalledOnce()
    expect(platformAuth.isAuthenticated.value).toBe(false)
    expect(platformAuth.abilities.value).toEqual([])
  })

  it('clears locally even when platform logout fails', async () => {
    logout.platform.mockRejectedValue(new Error('offline'))
    await platformAuth.login({ email: 'admin@zoniq.test', password: 'secret' })
    await expect(platformAuth.logout()).rejects.toThrow('offline')
    expect(platformAuth.isAuthenticated.value).toBe(false)
  })
})
