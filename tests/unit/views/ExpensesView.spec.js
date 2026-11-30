import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

const store = {
  expenses: [
    { id: 1, property_id: 2, category: 'utilities', amount: 1200, spent_at: '2026-11-02', vendor: 'Utility Co', note: '' },
  ],
  orgProperties: [{ id: 2, name: 'Maple' }],
  propertyById: vi.fn(() => ({ name: 'Maple' })),
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadProperties: vi.fn().mockResolvedValue([]),
  loadExpenses: vi.fn().mockResolvedValue([]),
  createExpense: vi.fn().mockResolvedValue({}),
  updateExpense: vi.fn().mockResolvedValue({}),
  removeExpense: vi.fn().mockResolvedValue({}),
  expenseReceipt: vi.fn().mockResolvedValue({ url: null }),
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

const { default: ExpensesView } = await import('@/views/ExpensesView.vue')

function render() {
  return mount(ExpensesView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
        DetailDrawer: { template: '<div><slot /></div>' },
        BaseModal: { template: '<div><slot /><slot name="footer" /></div>' },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  store.expenses = [
    { id: 1, property_id: 2, category: 'utilities', amount: 1200, spent_at: '2026-11-02', vendor: 'Utility Co', note: '' },
  ]
})

describe('ExpensesView', () => {
  it('loads expenses and properties on mount', async () => {
    render()
    await flushPromises()
    expect(store.loadExpenses).toHaveBeenCalled()
    expect(store.loadProperties).toHaveBeenCalled()
  })

  it('renders the pinned expense fields', () => {
    const wrapper = render()
    expect(wrapper.text()).toContain('Utility Co')
    expect(wrapper.text()).toContain('expenses.categoryUtilities')
  })

  it('posts the pinned create payload after validation', async () => {
    const wrapper = render()
    await wrapper.findAll('button').find((b) => b.text() === 'expenses.newExpense').trigger('click')
    await wrapper.find('input[type="number"]').setValue('500')
    await wrapper.find('input[type="date"]').setValue('2026-11-10')
    await wrapper.findAll('button').find((b) => b.text() === 'expenses.save').trigger('click')
    await flushPromises()

    expect(store.createExpense).toHaveBeenCalledWith(expect.objectContaining({
      amount: 500, spent_at: '2026-11-10', category: 'maintenance', property_id: 2,
    }))
  })
})
