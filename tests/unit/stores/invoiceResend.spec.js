import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const rentCharges = { resendInvoice: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { rentCharges } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  rentCharges.resendInvoice.mockResolvedValue([])
})

describe('invoice resend', () => {
  it('posts to the pinned resend-invoice path for the given charge', async () => {
    const store = useAppStore()
    await store.resendInvoice(11)
    expect(rentCharges.resendInvoice).toHaveBeenCalledWith(11)
  })
})
