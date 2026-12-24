import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

const store = {
  currentOrganization: {
    id: 1, name: 'Acme', billing_email: 'billing@acme.test', display_currency: 'BDT',
    plan: 'Pro', subscription_status: 'active', created_at: '2026-01-01',
  },
  orgProperties: [],
  orgUsers: [],
  personal_access_tokens: [{ id: 5, name: 'CI', abilities: ['*'], last_used_at: null, created_at: '2026-12-20' }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  loadPersonalAccessTokens: vi.fn().mockResolvedValue([]),
  createOrganization: vi.fn().mockResolvedValue({}),
  updateOrganization: vi.fn().mockResolvedValue({}),
  createPersonalAccessToken: vi.fn().mockResolvedValue({ token: 'secret-raw-token' }),
  revokePersonalAccessToken: vi.fn().mockResolvedValue({}),
  notification_preferences: null,
  loadNotificationPreferences: vi.fn().mockResolvedValue(null),
  updateNotificationPreferences: vi.fn().mockResolvedValue({}),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }) }
})
vi.mock('@/composables/useAuth', () => ({ currentUser: ref({ id: 9 }) }))
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: SettingsView } = await import('@/views/SettingsView.vue')

function render() {
  return mount(SettingsView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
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

describe('SettingsView workspace and PAT management', () => {
  it('loads tokens and shows the pinned list', async () => {
    const wrapper = render()
    await flushPromises()
    expect(store.loadPersonalAccessTokens).toHaveBeenCalled()
    expect(wrapper.text()).toContain('CI')
  })

  it('creates a workspace with the pinned payload', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('.page-header button').trigger('click')
    const inputs = wrapper.find('.modal').findAll('input')
    await inputs[0].setValue('New Org')
    await inputs[1].setValue('new@acme.test')
    await inputs[2].setValue('USD')
    await wrapper.find('.modal .btn-primary').trigger('click')
    await flushPromises()

    expect(store.createOrganization).toHaveBeenCalledWith({
      name: 'New Org', billing_email: 'new@acme.test', display_currency: 'USD',
    })
  })

  it('edits the current workspace', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('settings.editWorkspace')).trigger('click')
    const inputs = wrapper.find('.modal').findAll('input')
    await inputs[0].setValue('Acme Renamed')
    await wrapper.find('.modal .btn-primary').trigger('click')
    await flushPromises()

    expect(store.updateOrganization).toHaveBeenCalledWith(1, {
      name: 'Acme Renamed', billing_email: 'billing@acme.test', display_currency: 'BDT',
    })
  })

  it('creates a token and shows the raw token once', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text().includes('settings.patNew')).trigger('click')
    await wrapper.find('.modal input').setValue('Automation')
    await wrapper.find('.modal .btn-primary').trigger('click')
    await flushPromises()

    expect(store.createPersonalAccessToken).toHaveBeenCalledWith({ name: 'Automation' })
    expect(wrapper.find('.token-banner input').element.value).toBe('secret-raw-token')
  })

  it('revokes a token after confirmation', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody .btn-danger').trigger('click')
    await flushPromises()

    expect(window.confirm).toHaveBeenCalledWith('settings.patRevokeConfirm')
    expect(store.revokePersonalAccessToken).toHaveBeenCalledWith(5)
  })

  it('loads and saves staff notification preferences', async () => {
    const wrapper = render()
    await flushPromises()
    expect(store.loadNotificationPreferences).toHaveBeenCalledWith(9)

    const checkboxes = wrapper.findAll('.pref-check input')
    await checkboxes[0].setValue(false)
    await wrapper.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.updateNotificationPreferences).toHaveBeenCalledWith(9, {
      channels: { email: false, sms: false, push: true },
      categories: { rent_due: true, maintenance_updates: true, announcements: true },
    })
  })
})
