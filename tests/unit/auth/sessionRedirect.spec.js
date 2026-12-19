import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

const push = vi.fn()
const notify = vi.fn()
const isAuthenticated = ref(false)
const isLoggingOut = ref(false)
const activeOrganizationId = ref(1)
const organizations = ref([])
const hydrateSessionFromApi = vi.fn().mockResolvedValue(null)

vi.mock('@/composables/useAuth', () => ({
  isAuthenticated,
  isLoggingOut,
  activeOrganizationId,
  organizations,
  hydrateSessionFromApi,
}))
vi.mock('@/stores/app', () => ({
  useAppStore: () => ({ activeOrganizationId: 1, $state: {}, hydrateSession: vi.fn() }),
}))
vi.mock('@zoniq/shared/composables/useUi', () => ({ notify, toastStack: [], applyTheme: () => {} }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return {
    ...actual,
    useRoute: () => ({ meta: { public: false }, hash: '' }),
    useRouter: () => ({ push }),
  }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: App } = await import('@/App.vue')

function render() {
  return mount(App, {
    global: {
      stubs: {
        AppSidebar: { template: '<div />' },
        AppTopbar: { template: '<div />' },
        RouterView: { template: '<div />' },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  isAuthenticated.value = true
  isLoggingOut.value = false
})

describe('session loss', () => {
  it('re-hydrates a stored session from /auth/me on mount', async () => {
    render()
    await flushPromises()
    expect(hydrateSessionFromApi).toHaveBeenCalledOnce()
  })

  it('redirects a gated page and notifies on 401', async () => {
    render()
    await flushPromises()
    isAuthenticated.value = false
    await flushPromises()

    expect(notify).toHaveBeenCalledWith('errors.UNAUTHENTICATED', 'error')
    expect(push).toHaveBeenCalledWith({ name: 'login' })
  })

  it('does not show the expiry toast during an intentional logout', async () => {
    render()
    await flushPromises()
    isLoggingOut.value = true
    isAuthenticated.value = false
    await flushPromises()

    expect(notify).not.toHaveBeenCalledWith('errors.UNAUTHENTICATED', 'error')
    expect(push).not.toHaveBeenCalled()
  })
})
