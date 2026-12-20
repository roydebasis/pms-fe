import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

const store = reactive({
  paymentsDetailed: [{
    id: 1, rent_charge_id: 11, amount: 2500, paid_at: '2026-12-01', method: 'card', status: 'succeeded',
    tenant: { name: 'Alex', avatar_color: null }, unit: { unit_number: 'A1' },
    property: { name: 'Maple' }, charge: { id: 2 },
  }],
  refunds: [],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadPayments: vi.fn().mockResolvedValue([]),
  paymentProof: vi.fn().mockResolvedValue({ url: 'https://signed.example/proof' }),
  uploadPaymentProof: vi.fn().mockResolvedValue({}),
  loadRefunds: vi.fn().mockResolvedValue([]),
  createRefund: vi.fn().mockResolvedValue({}),
  refundDetail: vi.fn().mockResolvedValue({ id: 3, refund_trans_id: 'TX-1', amount: '500.00', applied: false }),
  resendInvoice: vi.fn().mockResolvedValue([]),
})

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: PaymentsView } = await import('@/views/PaymentsView.vue')

function render() {
  return mount(PaymentsView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        PaginationBar: { template: '<div />' },
        StatCard: { template: '<div />' },
        StatusBadge: { template: '<div />' },
        DetailDrawer: { template: '<div class="drawer"><slot /><slot name="footer" /></div>' },
        BaseModal: { template: '<div class="modal"><slot /><slot name="footer" /></div>' },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  store.refunds = []
})

describe('PaymentsView follow-through', () => {
  it('loads proof and refunds when a payment is opened', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()

    expect(store.paymentProof).toHaveBeenCalledWith(1)
    expect(store.loadRefunds).toHaveBeenCalledWith(1)
    expect(wrapper.text()).toContain('payments.proofTitle')
    expect(wrapper.text()).toContain('payments.refundsTitle')
  })

  it('creates a refund with the pinned amount and remarks', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text() === 'payments.addRefund').trigger('click')
    const modal = wrapper.find('.modal')
    await modal.find('input[type="number"]').setValue('500')
    await modal.find('input:not([type])').setValue('Overpayment')
    await modal.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.createRefund).toHaveBeenCalledWith(1, { amount: 500, remarks: 'Overpayment' })
  })

  it('resends the invoice for the payment charge', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'payments.resendInvoice').trigger('click')
    await flushPromises()

    expect(store.resendInvoice).toHaveBeenCalledWith(11)
  })

  it('opens the pinned refund detail from a refund row', async () => {
    store.refunds = [{ id: 3, payment_id: 1, amount: '500.00', remarks: 'Overpayment', status: 'pending' }]
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.find('.refund-item').trigger('click')
    await flushPromises()

    expect(store.refundDetail).toHaveBeenCalledWith(3)
    expect(wrapper.text()).toContain('payments.refundTrans')
    expect(wrapper.text()).toContain('TX-1')
  })
})
