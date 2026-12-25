// Browser-level API mock for E2E flows. Built only from pinned v1 paths and
// envelope shapes ({status,message,data,meta,links}); no live backend needed.
export const API_BASE = 'https://pms-be.test/api/v1'

export const organizations = [{ id: 1, name: 'Acme Property Group', slug: 'acme-property-group' }]

export const invitation = {
  id: 11,
  organization_id: 1,
  organization_renter_id: 3,
  name: 'Ivy Invitee',
  email: 'invited@acme.test',
  phone: '+8801700000004',
  invitation_type: 'new_renter',
  status: 'pending',
  expires_at: '2026-12-30T00:00:00.000000Z',
  accepted_at: null,
  created_at: '2026-12-20T00:00:00.000000Z',
}

export const preferences = {
  channels: { email: true, sms: false, push: true },
  categories: { rent_due: true, maintenance_updates: true, announcements: true },
}

function success(data, status = 200) {
  return { status: 'success', message: 'Success', data, meta: { current_page: 1, last_page: 1, per_page: 20, total: Array.isArray(data) ? data.length : 1 }, links: {} }
}

export async function mockApi(page, requests = []) {
  await page.route('**/api/v1/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    let path = url.pathname.replace('/api/v1', '')
    if (path.startsWith('/renter/') || path === '/renter') path = path.slice('/renter'.length) || '/'
    else if (path.startsWith('/platform/') || path === '/platform') path = path.slice('/platform'.length) || '/'
    const method = req.method()
    requests.push({ method, path, authorization: req.headers().authorization ?? null })

    const bearer = (req.headers().authorization ?? '').replace('Bearer ', '')
    const originHeader = req.headers().origin || req.headers().referer || page.url()
    let appPort = ''
    try { appPort = new URL(originHeader).port } catch { appPort = '' }
    const originSurface = appPort === '5174' ? 'renter' : appPort === '5175' ? 'platform' : 'staff'
    const surface = bearer.startsWith('staff-') ? 'staff'
      : bearer.startsWith('renter-') ? 'renter'
        : bearer.startsWith('platform-') ? 'platform' : null

    let data = []
    if (method === 'POST' && path === '/auth/login') {
      if (originSurface === 'renter') {
        data = { tenant: { id: 3, email: 'tenant@acme.test', email_verified_at: '2026-12-20T00:00:00.000000Z' }, token: 'renter-qa-token', token_type: 'Bearer' }
      } else if (originSurface === 'platform') {
        data = {
          admin: { id: 1, name: 'Platform Admin', email: 'admin@zoniq.test', role: 'admin' },
          abilities: ['platform.organizations.view', 'platform.plans.view'],
          token: 'platform-qa-token', token_type: 'Bearer',
        }
      } else {
        data = { user: { id: 1, email: 'orgadmin@acme.test' }, organizations, active_organization_id: 1, token: 'staff-qa-token', token_type: 'Bearer' }
      }
    } else if (method === 'GET' && path === '/auth/me') {
      data = surface === 'renter'
        ? { tenant: { id: 3, name: 'Ruby Tenant', email: 'tenant@acme.test', phone: null, email_verified_at: null, avatar: '', abilities: ['view_ledger', 'pay', 'download_statement'] }, organizations }
        : { user: { id: 1, name: 'Jane OrgAdmin', email: 'orgadmin@acme.test', phone: null, roles: [{ name: 'org_admin' }] }, organizations, active_organization_id: 1 }
    } else if (method === 'GET' && path === '/me') {
      data = { id: 1, name: 'Platform Admin', email: 'admin@zoniq.test', role: 'admin', abilities: ['platform.organizations.view', 'platform.plans.view'] }
    } else if (method === 'GET' && path === '/dashboard/summary') {
      data = {
        currency: 'BDT', properties: 0, units: 0, occupied_units: 0, occupancy: 0,
        collected: 0, outstanding: 0, billed: 0, pendingApprovals: 0,
        revenue: [0, 0, 0, 0, 0, 0], months: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        recentPayments: [], pendingProposals: [], activity: [], maintenance: [],
      }
    } else if (method === 'GET' && path === '/renter-invitations') {
      data = [invitation]
    } else if (method === 'POST' && path === '/renter-invitations') {
      data = { invitation: { ...invitation, ...req.postDataJSON() }, invitation_token: 'invite-token-1' }
    } else if (method === 'POST' && /^\/renter-invitations\/\d+\/resend$/.test(path)) {
      data = { invitation, invitation_token: 'invite-token-2' }
    } else if (method === 'POST' && /^\/renter-invitations\/\d+\/cancel$/.test(path)) {
      data = []
    } else if (method === 'GET' && /notification-preferences$/.test(path)) {
      data = preferences
    } else if (method === 'PUT' && /notification-preferences$/.test(path)) {
      data = req.postDataJSON()
    } else if (method === 'GET' && path === '/preferences') {
      data = preferences
    } else if (method === 'PUT' && path === '/preferences') {
      data = req.postDataJSON()
    } else if (method === 'GET' && path === '/personal-access-tokens') {
      data = []
    } else if (method === 'POST' && path === '/personal-access-tokens') {
      data = { id: 5, ...req.postDataJSON(), abilities: ['*'], active_organization_id: 1, last_used_at: null, expires_at: null, created_at: '2026-12-25T00:00:00.000000Z', token: 'raw-pat-token' }
    } else if (method === 'POST' && path === '/rent-increment-proposals') {
      data = { id: 9, organization_id: 1, ...req.postDataJSON(), current_rent: '20000.00', approved_rent: null, effective_from: '2027-01-01', basis: 'Manual proposal', status: 'pending', reviewed_by_user_id: null, reviewed_at: null, review_note: null, created_at: '2026-12-25T00:00:00.000000Z', updated_at: null }
    } else if (method === 'POST' && path === '/auth/logout') {
      data = []
    }

    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(success(data)) })
  })
}

export async function loginOn(page, origin, email = 'orgadmin@acme.test', password = 'password') {
  await page.goto(origin)
  await page.locator('input[type="email"]').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.locator('button[type="submit"]').click()
}
