import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  proposalsDetailed: [],
  orgProperties: [],
  orgLeases: [{ id: 7, next_increment_due_date: '2027-01-01' }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadProperties: vi.fn().mockResolvedValue([]),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadProposals: vi.fn().mockResolvedValue([]),
  approveProposal: vi.fn().mockResolvedValue({}),
  rejectProposal: vi.fn().mockResolvedValue({}),
  createProposal: vi.fn().mockResolvedValue({}),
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

const { default: ProposalsView } = await import('@/views/ProposalsView.vue')

function render() {
  return mount(ProposalsView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
        StatCard: { template: '<div />' },
        StatusBadge: { template: '<div />' },
        DetailDrawer: { template: '<div><slot /><slot name="footer" /></div>' },
        BaseModal: {
          props: ['open'],
          template: '<div class="modal" v-if="open"><slot /><slot name="footer" /></div>',
        },
      },
    },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('manual rent proposal creation', () => {
  it('posts the pinned proposal payload', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('.page-header .btn-primary').trigger('click')

    const modal = wrapper.find('.modal')
    await modal.find('select').setValue('7')
    await modal.find('input[type="number"]').setValue('28500')
    await modal.find('textarea').setValue('Market review')
    await modal.find('.btn-primary').trigger('click')
    await flushPromises()

    expect(store.createProposal).toHaveBeenCalledWith({
      lease_id: 7, proposed_rent: 28500, note: 'Market review',
    })
    expect(wrapper.find('.modal').exists()).toBe(false)
  })
})
