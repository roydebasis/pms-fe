import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  expenses: [{ id: 4, property_id: 2, category: 'utilities', amount: 1200, spent_at: '2026-11-02', vendor: 'Utility Co', note: '' }],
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
  expenseReceipt: vi.fn().mockResolvedValue({ url: 'https://signed.example/receipt' }),
  uploadExpenseReceipt: vi.fn().mockResolvedValue({}),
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

beforeEach(() => vi.clearAllMocks())

describe('ExpensesView receipt upload', () => {
  it('offers a file input per row and posts the pinned file field', async () => {
    const wrapper = render()
    await flushPromises()

    const input = wrapper.find('input[type="file"]')
    expect(input.exists()).toBe(true)

    const file = new File(['pdf'], 'receipt.pdf', { type: 'application/pdf' })
    await wrapper.vm.uploadReceipt(store.expenses[0], {
      target: { files: [file], value: 'receipt.pdf' },
    })
    await flushPromises()

    expect(store.uploadExpenseReceipt).toHaveBeenCalledOnce()
    const [id, form] = store.uploadExpenseReceipt.mock.calls[0]
    expect(id).toBe(4)
    expect(form.get('file')).toBe(file)
  })
})
