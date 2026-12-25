import { expect, test } from '@playwright/test'
import { loginOn, mockApi } from './mockApi'

const SURFACES = [
  { name: 'staff', origin: 'http://127.0.0.1:5173/staff', tokenKey: 'zoniq-token-staff', prefix: 'staff-', email: 'orgadmin@acme.test' },
  { name: 'renter', origin: 'http://127.0.0.1:5174/renter', tokenKey: 'zoniq-token-renter', prefix: 'renter-', email: 'tenant@acme.test' },
  { name: 'platform', origin: 'http://127.0.0.1:5175/platform', tokenKey: 'zoniq-token-platform', prefix: 'platform-', email: 'admin@zoniq.test' },
]

test('keeps staff, renter and platform tokens isolated in a real browser', async ({ page }) => {
  const requests = []
  await mockApi(page, requests)

  for (const surface of SURFACES) {
    await page.goto(surface.origin)
    await loginOn(page, `${surface.origin}/login`, surface.email)
    await expect.poll(() => page.evaluate((key) => Boolean(localStorage.getItem(key)), surface.tokenKey)).toBe(true)

    const storage = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('zoniq-token-')))
    expect(storage).toEqual([surface.tokenKey])
  }

  const authorized = requests.filter((r) => r.authorization)
  expect(authorized.length).toBeGreaterThan(0)
  for (const request of authorized) {
    expect(request.authorization, `${request.method} ${request.path}`).toMatch(/^Bearer (staff-|renter-|platform-)/)
  }
  const staffAuth = authorized.filter((r) => r.authorization.startsWith('Bearer staff-'))
  const renterAuth = authorized.filter((r) => r.authorization.startsWith('Bearer renter-'))
  const platformAuth = authorized.filter((r) => r.authorization.startsWith('Bearer platform-'))
  expect(staffAuth.some((r) => r.path === '/auth/me' || r.path === '/dashboard/summary')).toBe(true)
  expect(renterAuth.some((r) => r.path === '/auth/me')).toBe(true)
  expect(platformAuth.some((r) => r.path === '/me')).toBe(true)
})

for (const surface of SURFACES.filter((s) => s.name !== 'staff')) {
  test(`${surface.name} sign-out calls POST /auth/logout`, async ({ page }) => {
    const requests = []
    await mockApi(page, requests)
    await loginOn(page, `${surface.origin}/login`, surface.email)
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect.poll(() => requests.some((r) => r.method === 'POST' && r.path === '/auth/logout')).toBe(true)
    await expect.poll(() => page.evaluate((key) => Boolean(localStorage.getItem(key)), surface.tokenKey)).toBe(false)
  })
}
