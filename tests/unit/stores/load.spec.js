import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const list = {
  properties: vi.fn(),
  leases: vi.fn(),
  tenants: vi.fn(),
  payments: vi.fn(),
  proposals: vi.fn(),
  maintenance: vi.fn(),
  users: vi.fn(),
  roles: vi.fn(),
  expenses: vi.fn(),
  notifications: vi.fn(),
  auditEvents: vi.fn(),
  paymentMethods: vi.fn(),
  invitations: vi.fn(),
  rentCharges: vi.fn(),
  vacantUnits: vi.fn(),
}
const availablePermissions = vi.fn()
const categories = vi.fn()
const summary = vi.fn()
const activate = vi.fn()

vi.mock('@zoniq/shared/api', () => ({
  staffResources: {
    properties: { list: list.properties },
    leases: { list: list.leases },
    tenants: { list: list.tenants },
    payments: { list: list.payments },
    proposals: { list: list.proposals },
    maintenance: { list: list.maintenance },
    users: { list: list.users },
    roles: { list: list.roles, availablePermissions },
    expenses: { list: list.expenses },
    notifications: { list: list.notifications },
    auditEvents: { list: list.auditEvents },
    paymentMethods: { list: list.paymentMethods },
    invitations: { list: list.invitations },
    rentCharges: { list: list.rentCharges },
    vacantUnits: { list: list.vacantUnits },
    documents: { categories },
    dashboard: { summary },
    organizations: { activate },
  },
}))

const { useAppStore } = await import('@/stores/app')

const paged = (items) => ({ data: items, meta: { current_page: 1, last_page: 1, per_page: 20, total: items.length }, links: {} })

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  for (const fn of Object.values(list)) fn.mockResolvedValue(paged([]))
  availablePermissions.mockResolvedValue({ 1: 'users.view', 2: 'leases.view' })
  categories.mockResolvedValue([])
  summary.mockResolvedValue({})
  activate.mockResolvedValue({})
})

describe('API-backed load actions', () => {
  it('loads properties and their units from all pages', async () => {
    list.properties.mockImplementation(async ({ page }) => page === 1
      ? {
          data: [{ id: 1, name: 'A', units: [{ id: 2, property_id: 1, unit_number: 'A1', base_rent: '10.00', square_feet: 500 }] }],
          meta: { current_page: 1, last_page: 2, per_page: 20, total: 2 },
          links: {},
        }
      : paged([{ id: 3, name: 'B', units: [] }]))

    const store = useAppStore()
    await store.loadProperties({ q: 'a' })

    expect(list.properties).toHaveBeenCalledTimes(2)
    expect(list.properties).toHaveBeenCalledWith({ q: 'a', page: 1 })
    expect(store.properties).toHaveLength(2)
    expect(store.units[0]).toMatchObject({ id: 2, sqft: 500, base_rent: 10 })
    expect(store.isLoaded('properties')).toBe(true)
    expect(store.apiMeta('properties').total).toBe(2)
  })

  it('records API errors without leaving loading state set', async () => {
    list.payments.mockRejectedValue({ error_code: 'UNAUTHENTICATED' })
    const store = useAppStore()
    await expect(store.loadPayments()).rejects.toMatchObject({ error_code: 'UNAUTHENTICATED' })
    expect(store.isLoading('payments')).toBe(false)
    expect(store.apiError('payments')).toMatchObject({ error_code: 'UNAUTHENTICATED' })
    expect(store.isLoaded('payments')).toBe(false)
  })

  it('maps dashboard summary into the view stats and sets currency', async () => {
    summary.mockResolvedValue({
      currency: 'BDT',
      period: { from: '2026-11-01', to: '2026-11-30' },
      kpis: {
        total_properties: 2, total_units: 10, occupied_units: 5, occupancy_rate: 50,
        active_leases: 5, rent_collected_this_month: '100.00', outstanding_dues: '50.00',
        overdue_charges: 1,
      },
      rent_approval_queue: { count: 1, items: [{ id: 1, lease_id: 2, proposed_rent: '30.00', created_at: '2026-11-01T00:00:00+00:00' }] },
      recent_payments: [], activity_feed: null, maintenance_watchlist: [],
    })
    const store = useAppStore()
    await store.loadDashboard()

    expect(store.dashboardStats).toMatchObject({
      propertyCount: 2, unitCount: 10, occupied: 5, occupancy: 50,
      collected: 100, outstanding: 50, billed: 150, pendingApprovals: 1,
    })
    expect(store.dashboardStats.revenue).toEqual([])
  })

  it('maps object-shaped permission catalogues and role permissions', async () => {
    list.roles.mockResolvedValue(paged([
      { id: 4, name: 'Manager', is_system: false, permissions: { 1: 'users.view' } },
    ]))
    const store = useAppStore()
    await store.loadRoles()

    expect(store.permissions).toEqual([
      { id: 'users.view', name: 'users.view' },
      { id: 'leases.view', name: 'leases.view' },
    ])
    expect(store.role_has_permission).toEqual([{ role_id: 4, permission_id: 'users.view' }])
  })

  it('calls the activation endpoint before switching organization', async () => {
    const store = useAppStore()
    await store.setOrganization(5)
    expect(activate).toHaveBeenCalledWith(5)
    expect(store.activeOrganizationId).toBe(5)
  })

  it('reloads invitations and rent charges when switching organization', async () => {
    const store = useAppStore()
    store.activeOrganizationId = 1
    await store.loadInvitations()
    await store.loadRentCharges()
    expect(list.invitations).toHaveBeenCalledTimes(1)
    expect(list.rentCharges).toHaveBeenCalledTimes(1)

    await store.setOrganization(5)
    expect(list.invitations).toHaveBeenCalledTimes(2)
    expect(list.rentCharges).toHaveBeenCalledTimes(2)
  })
})
