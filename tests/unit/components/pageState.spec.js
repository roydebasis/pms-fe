import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import PageState from '@zoniq/shared/components/PageState.vue'
import PaginationBar from '@zoniq/shared/components/PaginationBar.vue'

vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

describe('PageState', () => {
  it('renders loading, error and empty states', () => {
    expect(mount(PageState, { props: { loading: true } }).text()).toContain('common.loading')
    expect(mount(PageState, { props: { error: { i18nKey: 'errors.PLAN_EXPIRED' } } }).text())
      .toContain('errors.PLAN_EXPIRED')
    expect(mount(PageState, { props: { empty: true } }).text()).toContain('common.noData')
  })
})

describe('PaginationBar', () => {
  it('emits page changes within bounds', async () => {
    const wrapper = mount(PaginationBar, {
      props: {
        meta: { current_page: 2, last_page: 3, per_page: 20, total: 50 },
        modelValue: 2,
      },
    })
    const buttons = wrapper.findAll('button')
    await buttons[0].trigger('click')
    await buttons[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[1], [3]])
  })

  it('is hidden for a single page', () => {
    const wrapper = mount(PaginationBar, {
      props: { meta: { current_page: 1, last_page: 1, per_page: 20, total: 3 }, modelValue: 1 },
    })
    expect(wrapper.find('nav').exists()).toBe(false)
  })
})
