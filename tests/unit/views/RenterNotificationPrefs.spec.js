import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  notifications: [],
  notificationPreferences: null,
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadNotifications: vi.fn().mockResolvedValue([]),
  loadNotificationPreferences: vi.fn().mockResolvedValue(null),
  updateNotificationPreferences: vi.fn().mockResolvedValue({}),
  markAllNotificationsRead: vi.fn().mockResolvedValue({}),
}

vi.mock('@renter/stores/app', () => ({ useRenterStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: NotificationsView } = await import('@renter/views/NotificationsView.vue')

function render() {
  return mount(NotificationsView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
      },
    },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('renter notification preferences', () => {
  it('loads and saves the pinned preferences payload', async () => {
    const wrapper = render()
    await flushPromises()
    expect(store.loadNotificationPreferences).toHaveBeenCalledOnce()

    const checkboxes = wrapper.findAll('.pref-check input')
    await checkboxes[1].setValue(true)
    await checkboxes[3].setValue(false)
    await wrapper.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.updateNotificationPreferences).toHaveBeenCalledWith({
      channels: { email: true, sms: true, push: true },
      categories: { rent_due: false, maintenance_updates: true, announcements: true },
    })
  })
})
