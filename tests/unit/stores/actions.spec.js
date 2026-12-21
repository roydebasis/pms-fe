import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const api = {
  proposals: { approve: vi.fn(), reject: vi.fn(), list: vi.fn() },
  payments: { create: vi.fn(), list: vi.fn() },
  maintenance: { update: vi.fn(), create: vi.fn(), comment: vi.fn(), list: vi.fn() },
  properties: { create: vi.fn(), createUnit: vi.fn(), list: vi.fn() },
  users: { create: vi.fn(), list: vi.fn() },
  roles: { update: vi.fn(), list: vi.fn(), availablePermissions: vi.fn() },
  rentCharges: { list: vi.fn() },
  dashboard: { summary: vi.fn() },
}

vi.mock('@zoniq/shared/api', () => ({ staffResources: api }))

const { useAppStore } = await import('@/stores/app')

const emptyPage = { data: [], meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 }, links: {} }

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  for (const resource of Object.values(api)) {
    for (const fn of Object.values(resource)) fn.mockResolvedValue(emptyPage)
  }
})

describe('API-backed store mutations', () => {
  it('approves a proposal then reloads proposals and dashboard', async () => {
    const store = useAppStore()
    await store.approveProposal(3)

    expect(api.proposals.approve).toHaveBeenCalledWith(3)
    expect(api.proposals.list).toHaveBeenCalled()
    expect(api.dashboard.summary).toHaveBeenCalled()
  })

  it('maps display payment methods to API enum values', async () => {
    const store = useAppStore()
    store.rent_charges = [{ id: 1, lease_id: 2 }]
    await store.recordPayment(1, 2500, 'Bank transfer')

    expect(api.payments.create).toHaveBeenCalledWith({
      lease_id: 2, rent_charge_id: 1, amount: 2500, method: 'bank_transfer',
    })
  })

  it('maps property create form fields to the pinned request', async () => {
    const store = useAppStore()
    await store.createProperty({ name: 'Maple', city: 'Dhaka', address: '12 Main', type: 'Apartment' })

    expect(api.properties.create).toHaveBeenCalledWith({
      name: 'Maple', type: 'residential', city: 'Dhaka', address_line_1: '12 Main', country: 'BD',
    })
  })

  it('sends role permission names, not internal ids', async () => {
    const store = useAppStore()
    store.roles = [{ id: 4, name: 'Manager' }]
    store.permissions = [{ id: 1, name: 'users.view' }, { id: 2, name: 'leases.view' }]
    store.role_has_permission = [{ role_id: 4, permission_id: 1 }]

    await store.toggleRolePermission(4, 2)
    expect(api.roles.update).toHaveBeenCalledWith(4, {
      permissions: ['users.view', 'leases.view'],
    })
  })

  it('updates maintenance status via PUT and reloads', async () => {
    const store = useAppStore()
    await store.updateMaintenanceStatus(7, 'in_progress')
    expect(api.maintenance.update).toHaveBeenCalledWith(7, { status: 'in_progress' })
    expect(api.maintenance.list).toHaveBeenCalled()
  })
})
