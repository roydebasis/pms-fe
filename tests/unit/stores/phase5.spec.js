import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const api = {
  properties: { list: vi.fn() },
  dashboard: { summary: vi.fn() },
  organizations: { activate: vi.fn() },
}
vi.mock('@zoniq/shared/api', () => ({ staffResources: api }))

const { useAppStore } = await import('@/stores/app')
const { runAction } = await import('@zoniq/shared/composables/useAction')
const { notify } = await import('@zoniq/shared/composables/useUi')
vi.mock('@zoniq/shared/composables/useUi', () => ({ notify: vi.fn() }))
vi.mock('@zoniq/shared/composables/useUi', () => ({ notify: vi.fn() }))

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('live-only store state', () => {
  it('starts empty and declares every API-backed collection', () => {
    const store = useAppStore()
    expect(store.organizations).toEqual([])
    expect(store.properties).toEqual([])
    expect(store.payments).toEqual([])
    expect(store.activeOrganizationId).toBeNull()
    for (const key of ['vacant_units', 'lease_documents', 'document_categories', 'payment_methods', 'expenses', 'notifications', 'audit_events']) {
      expect(store[key], key).toBeDefined()
    }
    expect(store.report ?? null).toBeNull()
  })

  it('hydrates organizations from the login payload', () => {
    const store = useAppStore()
    store.hydrateSession({
      organizations: [{ id: 4, name: 'Acme' }],
      activeOrganizationId: 4,
    })
    expect(store.currentOrganization).toEqual({ id: 4, name: 'Acme' })
  })

  it('does not fabricate dashboard figures before the summary loads', () => {
    const store = useAppStore()
    expect(store.dashboardStats.revenue).toEqual([])
    expect(store.dashboardStats.months).toEqual([])
    expect(store.dashboardStats.collected).toBe(0)
  })
})

describe('global error mapping', () => {
  it('maps a 402 error code to its i18n key and reports failure', async () => {
    const error = { error_code: 'PLAN_EXPIRED', i18nKey: 'errors.PLAN_EXPIRED' }
    const ok = await runAction(() => Promise.reject(error))
    expect(ok).toBe(false)
    expect(notify).toHaveBeenCalledWith(expect.stringContaining('plan'), 'error')
  })
})
