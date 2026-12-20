import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const payments = {
  getProof: vi.fn(),
  uploadProof: vi.fn(),
  refunds: vi.fn(),
  createRefund: vi.fn(),
  getRefund: vi.fn(),
}

vi.mock('@zoniq/shared/api', () => ({ staffResources: { payments } }))

const { useAppStore } = await import('@/stores/app')

const refundPage = {
  data: [{ id: 3, payment_id: 1, amount: '500.00', status: 'pending' }],
  meta: { current_page: 1, last_page: 1, per_page: 20, total: 1 },
  links: {},
}

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  payments.getProof.mockResolvedValue({ url: 'https://signed.example/proof' })
  payments.uploadProof.mockResolvedValue({})
  payments.refunds.mockResolvedValue(refundPage)
  payments.createRefund.mockResolvedValue({})
  payments.getRefund.mockResolvedValue({ id: 3, refund_trans_id: 'TX-1', amount: '500.00', applied: false })
})

describe('payment proof and refunds store actions', () => {
  it('reads the pinned proof and refund endpoints', async () => {
    const store = useAppStore()
    expect(await store.paymentProof(1)).toEqual({ url: 'https://signed.example/proof' })
    await store.loadRefunds(1)

    expect(payments.getProof).toHaveBeenCalledWith(1)
    expect(payments.refunds).toHaveBeenCalledWith(1)
    expect(store.refunds).toEqual(refundPage.data)
    expect(store.isLoaded('refunds')).toBe(true)
  })

  it('uploads the proof as multipart FormData', async () => {
    const store = useAppStore()
    const form = new FormData()
    form.append('file', new Blob(['x']), 'proof.pdf')
    await store.uploadPaymentProof(1, form)

    expect(payments.uploadProof).toHaveBeenCalledWith(1, form)
  })

  it('creates a refund with the pinned fields and reloads the list', async () => {
    const store = useAppStore()
    await store.createRefund(1, { amount: 500, remarks: 'Overpayment' })

    expect(payments.createRefund).toHaveBeenCalledWith(1, { amount: 500, remarks: 'Overpayment' })
    expect(payments.refunds).toHaveBeenCalledWith(1)
  })

  it('reads a single refund from the pinned detail endpoint', async () => {
    const store = useAppStore()
    const detail = await store.refundDetail(3)
    expect(payments.getRefund).toHaveBeenCalledWith(3)
    expect(detail.refund_trans_id).toBe('TX-1')
  })
})
