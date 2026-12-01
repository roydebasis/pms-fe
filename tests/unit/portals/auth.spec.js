import { beforeEach, describe, expect, it, vi } from 'vitest'

const login = { renter: vi.fn(), platform: vi.fn() }
const register = vi.fn()

vi.mock('@zoniq/shared/api', () => ({
  renterResources: { auth: { login: login.renter, register } },
  platformResources: { auth: { login: login.platform } },
}))

const renterAuth = await import('@renter/composables/useAuth')
const platformAuth = await import('@platform/composables/useAuth')

beforeEach(() => {
  vi.clearAllMocks()
  renterAuth.clearSession()
  platformAuth.logout()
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

  it('clears only the platform session on logout', () => {
    platformAuth.logout()
    expect(platformAuth.isAuthenticated.value).toBe(false)
    expect(platformAuth.abilities.value).toEqual([])
  })
})
