import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  orgInvitations: [{
    id: 11,
    organization_id: 1,
    email: 'tenant@acme.test',
    name: 'Tenant',
    phone: '01700000000',
    invitation_type: 'new_renter',
    status: 'pending',
    expires_at: '2026-12-30',
    created_at: '2026-12-20',
  }],
  orgLeases: [{ id: 7 }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  loadInvitations: vi.fn().mockResolvedValue([]),
  createInvitation: vi.fn().mockResolvedValue({ invitation_token: 'tok-1' }),
  resendInvitation: vi.fn().mockResolvedValue({ invitation_token: 'tok-2' }),
  cancelInvitation: vi.fn().mockResolvedValue({}),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: InvitationsView } = await import('@/views/InvitationsView.vue')

function render() {
  return mount(InvitationsView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        StatusBadge: { template: '<div />' },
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
  window.confirm = vi.fn(() => true)
})

describe('invitations view', () => {
  it('loads invitations on mount', async () => {
    const wrapper = render()
    await flushPromises()
    expect(store.loadInvitations).toHaveBeenCalled()
    expect(wrapper.text()).toContain('tenant@acme.test')
  })

  it('creates an invitation and displays the one-time token', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('.page-header button').trigger('click')
    const inputs = wrapper.findAll('.modal input')
    await inputs[0].setValue('New Tenant')
    await inputs[1].setValue('new@acme.test')
    await inputs[2].setValue('01700000001')
    await wrapper.find('.modal .btn-primary').trigger('click')
    await flushPromises()

    expect(store.createInvitation).toHaveBeenCalledWith({
      name: 'New Tenant',
      email: 'new@acme.test',
      phone: '01700000001',
    })
    expect(wrapper.find('.token-banner input').element.value).toBe('tok-1')
  })

  it('resends and cancels invitations', async () => {
    const wrapper = render()
    await flushPromises()
    const actions = wrapper.findAll('tbody .row-actions button')
    await actions[0].trigger('click')
    await flushPromises()
    expect(store.resendInvitation).toHaveBeenCalledWith(11)
    expect(wrapper.find('.token-banner input').element.value).toBe('tok-2')

    await wrapper.findAll('tbody .row-actions button')[1].trigger('click')
    await flushPromises()
    expect(store.cancelInvitation).toHaveBeenCalledWith(11)
  })

  it('filters by status and clears the filter', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('.toolbar button')[0].trigger('click')
    await wrapper.find('.filter-panel select').setValue('accepted')
    expect(wrapper.findAll('tbody tr')).toHaveLength(0)
    await wrapper.findAll('.toolbar button')[1].trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })
})
