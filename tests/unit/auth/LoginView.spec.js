import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

const login = vi.fn()
const push = vi.fn()
const notify = vi.fn()

vi.mock('@/composables/useAuth', () => ({ login }))
vi.mock('@zoniq/shared/composables/useUi', () => ({ notify }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRouter: () => ({ push }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key, locale: ref('en') }) }
})

const { default: LoginView } = await import('@/views/LoginView.vue')
const { ApiError } = await import('@zoniq/shared/api/errors')

function render() {
  return mount(LoginView, {
    global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('LoginView', () => {
  it('rejects empty credentials locally', async () => {
    const wrapper = render()
    await wrapper.find('form').trigger('submit')
    expect(login).not.toHaveBeenCalled()
    expect(notify).toHaveBeenCalledWith('auth.login.required', 'error')
  })

  it('submits trimmed credentials and navigates on success', async () => {
    login.mockResolvedValue({ token: 't' })
    const wrapper = render()
    await wrapper.find('#login-email').setValue('  alex@example.com  ')
    await wrapper.find('#login-password').setValue('secret')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(login).toHaveBeenCalledWith({ email: 'alex@example.com', password: 'secret' })
    expect(notify).toHaveBeenCalledWith('auth.login.success')
    expect(push).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('shows the mapped error code on failure', async () => {
    login.mockRejectedValue(new ApiError({ error_code: 'INVALID_CREDENTIALS' }))
    const wrapper = render()
    await wrapper.find('#login-email').setValue('alex@example.com')
    await wrapper.find('#login-password').setValue('wrong')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(notify).toHaveBeenCalledWith('errors.INVALID_CREDENTIALS', 'error')
    expect(push).not.toHaveBeenCalled()
  })
})
