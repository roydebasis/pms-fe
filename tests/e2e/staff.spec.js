import { expect, test } from '@playwright/test'
import { loginOn, mockApi } from './mockApi'

const STAFF = 'http://127.0.0.1:5173/staff'

test('signs in, re-hydrates from /auth/me on reload and toggles dark mode', async ({ page }) => {
  const requests = []
  await mockApi(page, requests)

  await page.goto(`${STAFF}/dashboard`)
  await expect(page).toHaveURL(/\/staff\/login/)

  await loginOn(page, `${STAFF}/login`)
  await expect(page).toHaveURL(/\/staff\/dashboard/)
  await expect(page.getByText('Jane OrgAdmin')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Jane OrgAdmin')).toBeVisible()
  expect(requests.some((r) => r.method === 'GET' && r.path === '/auth/me')).toBe(true)

  await page.getByTitle('Dark mode').click()
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark')
})

test('manages tenant invitations via pinned endpoints', async ({ page }) => {
  const requests = []
  await mockApi(page, requests)
  await loginOn(page, `${STAFF}/login`)
  await page.goto(`${STAFF}/invitations`)
  await expect(page.getByText('Ivy Invitee')).toBeVisible()

  await page.getByRole('button', { name: 'Invite tenant' }).first().click()
  const fields = page.locator('.modal input')
  await fields.nth(0).fill('New Tenant')
  await fields.nth(1).fill('new@acme.test')
  await fields.nth(2).fill('01700000001')
  await page.locator('.modal').getByRole('button', { name: 'Invite tenant' }).click()
  await expect(page.locator('.token-banner input')).toHaveValue('invite-token-1')

  await page.getByRole('button', { name: 'Resend' }).click()
  await expect(page.locator('.token-banner input')).toHaveValue('invite-token-2')

  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Cancel invitation' }).click()
  await expect.poll(() => requests.some((r) => r.method === 'POST' && /\/renter-invitations\/\d+\/cancel$/.test(r.path))).toBe(true)
})

test('has no horizontal overflow at 360px', async ({ page }) => {
  await mockApi(page)
  await page.setViewportSize({ width: 360, height: 780 })
  await loginOn(page, `${STAFF}/dashboard`)

  for (const route of ['dashboard', 'invitations', 'settings', 'users', 'proposals', 'maintenance']) {
    await page.goto(`${STAFF}/${route}`)
    await expect.poll(() => page.evaluate(() =>
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )).toBeLessThanOrEqual(0)
  }
})
