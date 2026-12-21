import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  chargesDetailed: [{
    id: 1, due_date: '2026-12-01', amount_due: 2500, status: 'pending',
    tenant: { name: 'Alex', email: 'a@example.com', phone: '' },
    property: { id: 2, name: 'Maple' }, unit: { unit_number: 'A1' },
  }],
  orgProperties: [{ id: 2, name: 'Maple' }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadProperties: vi.fn().mockResolvedValue([]),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadProposals: vi.fn().mockResolvedValue([]),
  loadRentCharges: vi.fn().mockResolvedValue([]),
  recordPayment: vi.fn().mockResolvedValue({}),
  resendInvoice: vi.fn().mockResolvedValue([]),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: RentChargesView } = await import('@/views/RentChargesView.vue')

function render() {
  return mount(RentChargesView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
        StatCard: { template: '<div />' },
        StatusBadge: { template: '<div />' },
        DetailDrawer: { template: '<div />' },
        BaseModal: { template: '<div />' },
      },
    },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('RentChargesView filters', () => {
  it('keeps only the search, status and advanced-filter controls in the toolbar', async () => {
    const wrapper = render()
    await flushPromises()

    expect(wrapper.findAll('.toolbar select')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('rentCharges.allPeriods')
  })

  it('sends the pinned preset enum and keeps every filter server-side', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text() === 'common.filters').trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'rentCharges.presetThisMonth').trigger('click')
    await flushPromises()

    expect(wrapper.vm.activePreset).toBe('this_month')
    expect(store.loadRentCharges).toHaveBeenCalledWith(expect.objectContaining({
      preset: 'this_month',
      due_from: undefined,
      due_to: undefined,
    }))
    expect(wrapper.text()).not.toContain('rentCharges.filterYear')
    expect(wrapper.text()).not.toContain('rentCharges.filterMonth')
  })
})
