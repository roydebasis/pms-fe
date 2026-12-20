import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const expenses = { getReceipt: vi.fn(), uploadReceipt: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { expenses } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  expenses.getReceipt.mockResolvedValue({ url: 'https://signed.example/receipt' })
  expenses.uploadReceipt.mockResolvedValue({ receipt_path: 'private/receipt.pdf' })
})

describe('expense receipt actions', () => {
  it('reads the signed receipt URL', async () => {
    const store = useAppStore()
    expect(await store.expenseReceipt(4)).toEqual({ url: 'https://signed.example/receipt' })
    expect(expenses.getReceipt).toHaveBeenCalledWith(4)
  })

  it('uploads the receipt as multipart FormData on the pinned path', async () => {
    const store = useAppStore()
    const form = new FormData()
    form.append('file', new Blob(['x']), 'receipt.pdf')
    await store.uploadExpenseReceipt(4, form)

    expect(expenses.uploadReceipt).toHaveBeenCalledWith(4, form)
    expect(expenses.uploadReceipt.mock.calls[0][1].get('file')).toBeInstanceOf(File)
  })
})
