import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'

const query = { page: '2', q: 'maple' }

const store = {
  dashboardStats: {
    properties: [], revenue: [], months: [], recentPayments: [], upcomingIncrements: [],
    maintenancePreview: [], propertyCount: 1, unitCount: 4, occupancy: 25, occupied: 1,
    collected: 500, collectionRate: 100, outstanding: 0, openMaintenance: 0,
    highPriority: 0, pendingApprovals: 0,
  },
  activityFeed: [],
  currentOrganization: { name: 'Acme' },
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadDashboard: vi.fn().mockResolvedValue({}),
  loadProperties: vi.fn().mockResolvedValue([]),
  loadPayments: vi.fn().mockResolvedValue([]),
  loadProposals: vi.fn().mockResolvedValue([]),
  loadMaintenance: vi.fn().mockResolvedValue([]),
  approveProposal: vi.fn().mockResolvedValue({}),
  rejectProposal: vi.fn().mockResolvedValue({}),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('@/composables/useAuth', () => ({ currentUser: ref({ id: 1, name: 'Alex Morgan' }) }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return {
    ...actual,
    useRoute: () => ({ query }),
    useRouter: () => ({ push: vi.fn() }),
  }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: DashboardView } = await import('@/views/DashboardView.vue')

function render() {
  return mount(DashboardView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: defineComponent({ name: 'PaginationBar', props: ['modelValue'], template: '<div />' }),
        StatCard: { template: '<div />' },
        StatusBadge: { template: '<div />' },
      },
    },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('DashboardView', () => {
  it('uses the shared route query for its loaders and pagination', async () => {
    const wrapper = render()
    await flushPromises()

    expect(store.loadDashboard).toHaveBeenCalledWith({ page: 2, q: 'maple' })
    expect(store.loadProperties).toHaveBeenCalledWith({ page: 2, q: 'maple' })
    expect(wrapper.findComponent({ name: 'PaginationBar' }).props('modelValue')).toBe(2)
    expect(wrapper.text()).toContain('Alex Morgan')
  })
})
