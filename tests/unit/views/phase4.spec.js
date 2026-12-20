import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'

const store = {
  notifications: [{ id: 1, type: 'rent_due', title: 'Rent due', body: '', read_at: null, created_at: '2026-11-01' }],
  audit_events: [{ id: 1, action: 'lease.created', created_at: '2026-11-01' }],
  vacant_units: [{ id: 2, property_id: 1, unit_number: 'A1', base_rent: '500.00', square_feet: 500, vacant_since: '2026-10-01', vacancy_duration_days: 31 }],
  document_categories: [
    { value: 'agreement', label: 'Agreement', visibility: 'shared' },
    { value: 'nid', label: 'NID', visibility: 'staff_only' },
  ],
  lease_documents: [{ id: 3, type: 'agreement', uploaded_at: '2026-11-01' }],
  orgProperties: [{ id: 1, name: 'Maple' }],
  users: [{ id: 6, name: 'Tenant', renter_id: 4 }],
  property_documents: [],
  tenant_documents: [],
  payment_methods: [{ value: 'card', label: 'Card', gateway: 'stripe' }],
  leases: [{ id: 7 }],
  activeOrganizationId: 1,
  currentOrganization: { name: 'Acme' },
  api: { dashboard: { currency: 'BDT' } },
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  propertyById: vi.fn(() => ({ name: 'Maple' })),
  loadNotifications: vi.fn().mockResolvedValue({}),
  markNotificationRead: vi.fn().mockResolvedValue({}),
  markAllNotificationsRead: vi.fn().mockResolvedValue({}),
  loadAuditEvents: vi.fn().mockResolvedValue({}),
  loadVacantUnits: vi.fn().mockResolvedValue({}),
  loadLeaseDocuments: vi.fn().mockResolvedValue({}),
  loadProperties: vi.fn().mockResolvedValue([]),
  loadTenants: vi.fn().mockResolvedValue([]),
  loadPropertyDocuments: vi.fn().mockResolvedValue([]),
  uploadPropertyDocument: vi.fn().mockResolvedValue({}),
  propertyDocumentDownload: vi.fn().mockResolvedValue({ url: null }),
  loadTenantDocuments: vi.fn().mockResolvedValue([]),
  uploadTenantDocument: vi.fn().mockResolvedValue({}),
  tenantDocumentDownload: vi.fn().mockResolvedValue({ url: null }),
  loadDocumentChecklist: vi.fn().mockResolvedValue([{ type: 'agreement', label: 'Agreement', uploaded: true, count: 1 }]),
  leaseDocumentDownload: vi.fn().mockResolvedValue({ url: null }),
  loadDocumentCategories: vi.fn().mockResolvedValue({}),
  loadLeases: vi.fn().mockResolvedValue({}),
  loadPaymentMethods: vi.fn().mockResolvedValue({}),
  paymentIntent: vi.fn().mockResolvedValue({ client_secret: 'secret' }),
  sslcommerzSession: vi.fn().mockResolvedValue({ session_key: 'key' }),
  loadIdentityDocument: vi.fn().mockResolvedValue({ url: null }),
  uploadIdentityDocument: vi.fn().mockResolvedValue({}),
  userAvatar: vi.fn().mockResolvedValue({ url: null }),
  organizationLogo: vi.fn().mockResolvedValue({ url: null }),
  uploadUserAvatar: vi.fn().mockResolvedValue({}),
  uploadOrganizationLogo: vi.fn().mockResolvedValue({}),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('@/composables/useAuth', () => ({ currentUser: ref({ id: 1, name: 'Alex Morgan' }) }))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual('vue-router')
  return { ...actual, useRoute: () => ({ query: {} }), useRouter: () => ({ push: vi.fn() }) }
})
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const stubs = {
  PageState: { template: '<div />' },
  PaginationBar: { template: '<div />' },
}

beforeEach(() => vi.clearAllMocks())

describe('Phase 4 views', () => {
  it('renders and loads notifications', async () => {
    const { default: View } = await import('@/views/NotificationsView.vue')
    const wrapper = mount(View, { global: { stubs } })
    await flushPromises()
    expect(store.loadNotifications).toHaveBeenCalled()
    expect(wrapper.text()).toContain('Rent due')
  })

  it('renders the audit timeline', async () => {
    const { default: View } = await import('@/views/AuditView.vue')
    const wrapper = mount(View, { global: { stubs } })
    await flushPromises()
    expect(store.loadAuditEvents).toHaveBeenCalled()
    expect(wrapper.text()).toContain('lease.created')
  })

  it('renders vacant units from the API', async () => {
    const { default: View } = await import('@/views/VacantUnitsView.vue')
    const wrapper = mount(View, { global: { stubs } })
    await flushPromises()
    expect(store.loadVacantUnits).toHaveBeenCalled()
    expect(wrapper.text()).toContain('A1')
  })

  it('loads the document checklist and labels staff_only categories', async () => {
    const { default: View } = await import('@/views/DocumentsView.vue')
    const wrapper = mount(View, { global: { stubs } })
    await flushPromises()
    expect(store.loadDocumentChecklist).toHaveBeenCalledWith(7)
    expect(store.loadDocumentCategories).toHaveBeenCalled()
    expect(wrapper.text()).toContain('documents.staffOnly')
  })

  it('shows initials when no avatar image is available', async () => {
    const { default: View } = await import('@/views/AvatarsView.vue')
    const wrapper = mount(View, { global: { stubs } })
    await flushPromises()
    expect(store.userAvatar).toHaveBeenCalled()
    expect(wrapper.text()).toContain('AM')
  })

  it('renders the payment method catalogue and starts a Stripe intent', async () => {
    const { default: View } = await import('@/views/PaymentMethodsView.vue')
    const wrapper = mount(View, { global: { stubs } })
    await flushPromises()
    await wrapper.find('select').setValue('card')
    const inputs = wrapper.findAll('input')
    await inputs[0].setValue('100')
    await inputs[1].setValue('7')
    await wrapper.findAll('button').find((b) => b.text() === 'paymentMethods.checkout').trigger('click')
    await flushPromises()
    expect(store.paymentIntent).toHaveBeenCalledWith(expect.not.objectContaining({ method: expect.anything() }))
    expect(store.paymentIntent).toHaveBeenCalledWith(expect.objectContaining({ amount: 100, lease_id: 7 }))
  })
})
