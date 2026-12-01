import { beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import router from '@/router'
import { clearSession, isAuthenticated } from '@/composables/useAuth'
import { setToken } from '@zoniq/shared/api/token'

beforeEach(async () => {
  clearSession()
  await router.replace('/landing')
  await flushPromises()
})

describe('router auth guard', () => {
  it('redirects signed-out users from app routes to /login', async () => {
    expect(isAuthenticated.value).toBe(false)
    await router.push('/dashboard')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('keeps public pages reachable while signed out', async () => {
    await router.push('/signup')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('signup')
  })

  it('redirects signed-in users away from auth pages', async () => {
    setToken('staff', 'token')
    isAuthenticated.value = true
    await router.push('/login')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('dashboard')
  })
})
