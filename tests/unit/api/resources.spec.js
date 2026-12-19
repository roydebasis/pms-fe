import { describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { createApiClient } from '@zoniq/shared/api/client'
import {
  createPlatformResources,
  createRenterResources,
  createStaffResources,
} from '@zoniq/shared/api/resources'
import { downloadSignedUrl, needsFreshLink, openSignedUrl, servePaths } from '@zoniq/shared/api/signedUrl'
import staffSpec from '../../../docs/api/openapi/staff.json'
import renterSpec from '../../../docs/api/openapi/renter.json'
import platformSpec from '../../../docs/api/openapi/platform.json'
import { server } from '../../mocks/server'

const BASE = 'http://localhost:8000/api/v1'

function capture(surface = '') {
  const seen = []
  const pattern = `${BASE}${surface}/*`
  const handler = ({ request }) => {
    seen.push({ method: request.method, url: request.url, headers: request.headers })
    return HttpResponse.json({
      status: 'success',
      message: 'Success',
      data: { id: 1 },
      meta: { current_page: 2, last_page: 3, per_page: 20, total: 45 },
      links: { first: 'a', last: 'b', prev: null, next: 'c' },
    })
  }
  server.use(
    http.get(pattern, handler),
    http.post(pattern, handler),
    http.put(pattern, handler),
    http.patch(pattern, handler),
    http.delete(pattern, handler),
  )
  return seen
}

function staff() {
  return createStaffResources(createApiClient({ baseUrl: BASE, surface: 'staff' }))
}

describe('staff resources use pinned paths', () => {
  it('reads the dashboard summary', async () => {
    const seen = capture()
    await staff().dashboard.summary()
    expect(seen[0].method).toBe('GET')
    expect(new URL(seen[0].url).pathname).toBe('/api/v1/dashboard/summary')
  })

  it('reads the pinned /auth/me session endpoint', async () => {
    const seen = capture()
    await staff().auth.me()
    expect(seen[0].method).toBe('GET')
    expect(new URL(seen[0].url).pathname).toBe('/api/v1/auth/me')
  })

  it('passes page queries and returns list metadata', async () => {
    capture()
    const result = await staff().properties.list({ page: 2, q: '' })
    expect(result.meta).toEqual({ current_page: 2, last_page: 3, per_page: 20, total: 45 })
    expect(result.links.next).toBe('c')
  })

  it('uses the pinned nested paths for units, documents and identity documents', async () => {
    const seen = capture()
    const api = staff()
    await api.properties.listUnits(3)
    await api.documents.leaseChecklist(7)
    await api.documents.downloadLeaseDocument(7, 9)
    await api.identityDocuments.get(7, 4)
    expect(seen.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
      'GET /api/v1/properties/3/units',
      'GET /api/v1/leases/7/document-checklist',
      'GET /api/v1/leases/7/documents/9/download',
      'GET /api/v1/leases/7/occupants/4/identity-document',
    ])
  })

  it('uploads multipart files without an explicit Content-Type', async () => {
    const seen = capture()
    const form = new FormData()
    form.append('file', new Blob(['x']), 'a.png')
    await staff().avatars.uploadUserAvatar(5, form)
    expect(seen[0].method).toBe('POST')
    expect(new URL(seen[0].url).pathname).toBe('/api/v1/users/5/avatar')
    expect(seen[0].headers.get('content-type')).toContain('multipart/form-data')
    expect(seen[0].headers.get('content-type')).not.toContain('application/json')
  })

  it('returns raw bytes for the CSV/XLSX report export', async () => {
    server.use(http.get(`${BASE}/reports/export`, () =>
      new HttpResponse('period,income\n2026-11,100.00', {
        headers: { 'content-type': 'text/csv; charset=UTF-8' },
      })))

    const blob = await staff().reports.export({ type: 'monthly-income', format: 'csv' })
    expect(blob).toBeInstanceOf(Blob)
    expect(await blob.text()).toContain('period,income')
  })

  it('uses PUT for updates and POST for proposal decisions', async () => {
    const seen = capture()
    const api = staff()
    await api.maintenance.update(12, { status: 'in_progress' })
    await api.proposals.approve(8)
    expect(seen.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
      'PUT /api/v1/maintenance-requests/12',
      'POST /api/v1/rent-increment-proposals/8/approve',
    ])
  })
})

describe('surface isolation', () => {
  it('does not expose staff-only resources on the renter client', () => {
    const renter = createRenterResources(createApiClient({ baseUrl: `${BASE}/renter`, surface: 'renter' }))
    expect(Object.keys(renter)).not.toContain('users')
    expect(Object.keys(renter)).toContain('dashboard')
    expect(Object.keys(renter)).not.toContain('properties')
    expect(Object.keys(renter)).not.toContain('expenses')
  })

  it('uses only renter paths', async () => {
    const seen = capture('/renter')
    const renter = createRenterResources(
      createApiClient({ baseUrl: `${BASE}/renter`, surface: 'renter' }),
    )
    await renter.avatars.uploadAvatar(new FormData())
    await renter.documents.scopedDownload(3)
    expect(seen.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
      'POST /api/v1/renter/avatar',
      'GET /api/v1/renter/scoped-documents/3/download',
    ])
  })

  it('uses platform paths for plans and avatars', async () => {
    const seen = capture('/platform')
    const platform = createPlatformResources(
      createApiClient({ baseUrl: `${BASE}/platform`, surface: 'platform' }),
    )
    await platform.platform.updatePlan(2, { name: 'Pro' })
    await platform.avatars.avatar()
    expect(seen.map((r) => `${r.method} ${new URL(r.url).pathname}`)).toEqual([
      'PUT /api/v1/platform/plans/2',
      'GET /api/v1/platform/me/avatar',
    ])
  })
})

// Every exported resource method is called once with placeholder arguments,
// then its method+path is checked against the pinned OpenAPI document. This
// prevents a resource from drifting to a path the contract does not define.
function argsFor(fn) {
  const source = fn.toString().replace(/\s+/g, ' ')
  const match = source.match(/^[^(]*\(([^)]*)\)/)
  if (!match || !match[1].trim()) return []
  return match[1].split(',').map((raw) => {
    const name = raw.trim().split('=')[0].replace(/\.\.\./, '')
    if (/form|file/i.test(name)) return new FormData()
    if (/body|payload/i.test(name)) return {}
    if (/query|filter/i.test(name)) return {}
    return 1
  })
}

async function expectAllPathsPinned(group, surface, spec) {
  const seen = capture(surface)
  const functions = []
  const collect = (node) => {
    for (const value of Object.values(node)) {
      if (typeof value === 'function') functions.push(value)
      else if (value && typeof value === 'object') collect(value)
    }
  }
  collect(group)
  for (const fn of functions) await fn(...argsFor(fn))

  expect(seen).toHaveLength(functions.length)
  const matches = (template, concrete) => {
    const escaped = template.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = escaped.replace(/\\\{[^}]+\\\}/g, '[^/]+')
    return new RegExp(`^${pattern}$`).test(concrete)
  }
  for (const { method, url } of seen) {
    const path = new URL(url).pathname.replace(`/api/v1${surface}`, '')
    const verb = method.toLowerCase()
    const found = Object.entries(spec.paths).some(
      ([template, operations]) => operations[verb] && matches(template, path),
    )
    expect(found, `${method} ${path}`).toBe(true)
  }
  server.resetHandlers()
}

describe('every resource path is pinned', () => {
  it('staff resources', async () => {
    await expectAllPathsPinned(staff(), '', staffSpec)
  }, 20000)

  it('renter resources', async () => {
    const api = createApiClient({ baseUrl: `${BASE}/renter`, surface: 'renter' })
    await expectAllPathsPinned(createRenterResources(api), '/renter', renterSpec)
  })

  it('platform resources', async () => {
    const api = createApiClient({ baseUrl: `${BASE}/platform`, surface: 'platform' })
    await expectAllPathsPinned(createPlatformResources(api), '/platform', platformSpec)
  })
})

describe('signed URLs', () => {
  it('detects expired/revoked responses', () => {
    expect(needsFreshLink({ status: 403 })).toBe(true)
    expect(needsFreshLink({ status: 404 })).toBe(true)
    expect(needsFreshLink({ status: 422 })).toBe(false)
  })

  it('opens and downloads without storing the URL', () => {
    const open = vi.fn()
    const click = vi.fn()
    const anchor = { click, remove: vi.fn(), href: '', download: '' }
    const windowImpl = {
      open,
      document: {
        createElement: () => anchor,
        body: { appendChild: vi.fn() },
      },
    }
    expect(openSignedUrl('https://signed', windowImpl)).toBe(true)
    expect(downloadSignedUrl('https://signed', 'a.pdf', windowImpl)).toBe(true)
    expect(open).toHaveBeenCalledWith('https://signed', '_blank', 'noopener')
    expect(click).toHaveBeenCalledOnce()
    expect(anchor.remove).toHaveBeenCalledOnce()
  })

  it('ignores empty URLs and missing documents', () => {
    expect(openSignedUrl('', { open: vi.fn() })).toBe(false)
    expect(downloadSignedUrl('', 'x', { document: {} })).toBe(false)
    expect(downloadSignedUrl('https://signed', 'x', {})).toBe(false)
  })

  it('builds serve paths from the pinned specs', () => {
    const paths = Object.fromEntries(
      Object.entries(servePaths).map(([name, build]) => [name, build(7)]),
    )
    expect(paths).toEqual({
      occupantIdentity: '/occupant-identity-documents/7/serve',
      leaseDocument: '/lease-documents/7/serve',
      userAvatar: '/user-avatars/7/serve',
      organizationLogo: '/organization-logos/7/serve',
      expenseReceipt: '/expenses/7/receipt/serve',
      paymentProof: '/payment-proofs/7/serve',
      propertyDocument: '/property-documents/7/serve',
      tenantDocument: '/tenant-documents/7/serve',
      renterAvatar: '/avatars/7/serve',
      renterDocument: '/documents/7/serve',
      renterScopedDocument: '/scoped-documents/7/serve',
      platformAvatar: '/avatars/7/serve',
    })
  })
})
