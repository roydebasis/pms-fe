import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  leases: [{ id: 7, status: 'active' }],
  orgLeases: [{ id: 7, status: 'active' }],
  leasesDetailed: [{
    id: 7, status: 'active', monthly_rent: 25000, rent_increment_mode: 'cpi',
    start_date: '2026-01-01', end_date: null, next_increment_due_date: null,
    revisionCount: 0, tenant: { name: 'Alex', email: 'a@example.com', avatar_color: null },
    unit: { unit_number: 'A1' }, property: { name: 'Maple' },
  }],
  lease_rent_revisions: [],
  rent_increment_proposals: [],
  rent_charges: [],
  orgProperties: [{ id: 1, name: 'Maple' }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadProperties: vi.fn().mockResolvedValue([]),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadProposals: vi.fn().mockResolvedValue([]),
  terminateLease: vi.fn().mockResolvedValue({}),
  loadRentRevisions: vi.fn().mockResolvedValue([]),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key, params) => params ? `${key}:${JSON.stringify(params)}` : key }) }
})

const { default: LeasesView } = await import('@/views/LeasesView.vue')

function render() {
  return mount(LeasesView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
        StatusBadge: { template: '<div />' },
        DetailDrawer: { template: '<div class="drawer"><slot /><slot name="footer" /></div>' },
        BaseModal: {
          props: ['open'],
          template: '<div class="modal" v-if="open"><slot /><slot name="footer" /></div>',
        },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  store.leasesDetailed[0].status = 'active'
})

describe('LeasesView termination', () => {
  it('posts the pinned end_date from the confirmation modal', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()

    await wrapper.findAll('.drawer button').find((b) => b.text() === 'leases.terminateLease').trigger('click')
    await flushPromises()

    const modal = wrapper.find('.modal')
    await modal.find('input[type="date"]').setValue('2026-12-31')
    await modal.findAll('button').find((b) => b.text() === 'leases.terminateLease').trigger('click')
    await flushPromises()

    expect(store.terminateLease).toHaveBeenCalledWith(7, { end_date: '2026-12-31T00:00:00Z' })
  })

  it('loads rent revisions when the lease drawer opens', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()

    expect(store.loadRentRevisions).toHaveBeenCalledWith(7)
  })

  it('does not offer termination for a non-active lease', async () => {
    store.leasesDetailed[0].status = 'terminated'
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.drawer button').some((b) => b.text() === 'leases.terminateLease')).toBe(false)
  })
})
