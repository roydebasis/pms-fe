import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const staffStore = {
  orgUnits: [{ id: 5 }],
  maintenanceDetailed: [{
    id: 4, title: 'Leak', priority: 'high', status: 'open',
    unit: { unit_number: 'A1' }, property: { name: 'Maple' },
    reporter: { name: 'Alex' }, assignee: null, created_at: '2026-01-01',
    comments: [{ id: 2, body: 'Fixed', author: { name: 'Sam' } }],
  }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadMaintenance: vi.fn().mockResolvedValue([]),
  loadMaintenanceComments: vi.fn().mockResolvedValue([]),
  updateMaintenanceStatus: vi.fn().mockResolvedValue({}),
  addComment: vi.fn().mockResolvedValue({}),
  addMaintenanceRequest: vi.fn().mockResolvedValue({}),
}

const renterStore = {
  leases: [],
  maintenance: [{ id: 4, title: 'Leak', priority: 'high', status: 'open' }],
  maintenanceComments: {},
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadMaintenance: vi.fn().mockResolvedValue([]),
  loadMaintenanceComments: vi.fn().mockResolvedValue([]),
  addMaintenance: vi.fn().mockResolvedValue({}),
  addMaintenanceComment: vi.fn().mockResolvedValue({}),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => staffStore }))
vi.mock('@renter/stores/app', () => ({ useRenterStore: () => renterStore }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: StaffView } = await import('@/views/MaintenanceView.vue')
const { default: RenterView } = await import('@renter/views/MaintenanceView.vue')

const stubs = {
  PageState: { template: '<div />' },
  PaginationBar: { template: '<div />' },
  StatCard: { template: '<div />' },
  StatusBadge: { template: '<span class="status-badge" />' },
  DetailDrawer: { template: '<div class="drawer"><slot /><slot name="footer" /></div>' },
  BaseModal: { template: '<div />' },
}

beforeEach(() => vi.clearAllMocks())

describe('maintenance comment history', () => {
  it('loads staff comments when the request drawer opens', async () => {
    const wrapper = mount(StaffView, { global: { stubs } })
    await flushPromises()
    await wrapper.find('.board-card').trigger('click')
    await flushPromises()

    expect(staffStore.loadMaintenanceComments).toHaveBeenCalledWith(4)
    expect(wrapper.text()).toContain('Fixed')
  })

  it('loads renter comments when expanding history', async () => {
    const wrapper = mount(RenterView, { global: { stubs } })
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text() === 'renter.history').trigger('click')
    await flushPromises()

    expect(renterStore.loadMaintenanceComments).toHaveBeenCalledWith(4)
  })
})
