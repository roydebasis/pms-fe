import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

const register = vi.fn()
const push = vi.fn()
const notify = vi.fn()

vi.mock('@/composables/useAuth', () => ({ register }))
vi.mock('@zoniq/shared/composables/useUi', () => ({ notify }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRouter: () => ({ push }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key, locale: ref('en') }) }
})

const { default: SignupView } = await import('@/views/SignupView.vue')
const { ApiError } = await import('@zoniq/shared/api/errors')

function render() {
  return mount(SignupView, {
    global: { stubs: { RouterLink: { template: '<a><slot /></a>' } } },
  })
}

async function fill(wrapper) {
  await wrapper.find('#signup-name').setValue('Alex Morgan')
  await wrapper.find('#signup-organization').setValue('Acme Properties')
  await wrapper.find('#signup-email').setValue('alex@example.com')
  await wrapper.find('#signup-billing-email').setValue('billing@example.com')
  await wrapper.find('#signup-phone').setValue('01700000000')
  await wrapper.find('#signup-password').setValue('secret')
  await wrapper.find('#signup-password-confirmation').setValue('secret')
}

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
})

describe('SignupView', () => {
  it('does not render a plan selector', () => {
    const wrapper = render()
    expect(wrapper.find('.plan-row').exists()).toBe(false)
  })

  it('requires every pinned field', async () => {
    const wrapper = render()
    await wrapper.find('form').trigger('submit')
    expect(register).not.toHaveBeenCalled()
    expect(notify).toHaveBeenCalledWith('auth.signup.required', 'error')
  })

  it('rejects mismatched passwords', async () => {
    const wrapper = render()
    await fill(wrapper)
    await wrapper.find('#signup-password-confirmation').setValue('different')
    await wrapper.find('form').trigger('submit')
    expect(register).not.toHaveBeenCalled()
    expect(notify).toHaveBeenCalledWith('errors.VALIDATION_ERROR', 'error')
  })

  it('posts the pinned RegisterRequest payload and navigates on success', async () => {
    register.mockResolvedValue({ token: 't' })
    const wrapper = render()
    await fill(wrapper)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(register).toHaveBeenCalledWith({
      owner_name: 'Alex Morgan',
      organization_name: 'Acme Properties',
      email: 'alex@example.com',
      billing_email: 'billing@example.com',
      phone: 1700000000,
      password: 'secret',
      password_confirmation: 'secret',
    })
    expect(notify).toHaveBeenCalledWith('auth.signup.success')
    expect(push).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('shows the mapped error code on failure', async () => {
    register.mockRejectedValue(new ApiError({ error_code: 'VALIDATION_ERROR' }))
    const wrapper = render()
    await fill(wrapper)
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(notify).toHaveBeenCalledWith('errors.VALIDATION_ERROR', 'error')
    expect(push).not.toHaveBeenCalled()
  })
})
