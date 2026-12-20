import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

const openSignedUrl = vi.fn(() => true)
vi.mock('@zoniq/shared/api/signedUrl', () => ({ openSignedUrl }))

const store = reactive({
  leases: [{ id: 1 }],
  orgProperties: [{ id: 2, name: 'Maple' }],
  users: [{ id: 3, name: 'Nadia', renter_id: 9 }],
  document_categories: [{ value: 'deed', label: 'Deed', visibility: 'staff_only' }],
  lease_documents: [],
  property_documents: [],
  tenant_documents: [],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  loadProperties: vi.fn().mockResolvedValue([]),
  loadTenants: vi.fn().mockResolvedValue([]),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadDocumentCategories: vi.fn().mockResolvedValue([]),
  loadDocumentChecklist: vi.fn().mockResolvedValue([]),
  loadLeaseDocuments: vi.fn().mockResolvedValue([]),
  leaseDocumentDownload: vi.fn().mockResolvedValue({ url: 'https://signed.example/lease' }),
  loadPropertyDocuments: vi.fn().mockResolvedValue([]),
  uploadPropertyDocument: vi.fn().mockResolvedValue({}),
  propertyDocumentDownload: vi.fn().mockResolvedValue({ url: 'https://signed.example/property' }),
  loadTenantDocuments: vi.fn().mockResolvedValue([]),
  uploadTenantDocument: vi.fn().mockResolvedValue({}),
  tenantDocumentDownload: vi.fn().mockResolvedValue({ url: 'https://signed.example/tenant' }),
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

const { default: DocumentsView } = await import('@/views/DocumentsView.vue')

function render() {
  return mount(DocumentsView, {
    global: { stubs: { PageState: { template: '<div />' } } },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  store.orgProperties = [{ id: 2, name: 'Maple' }]
  store.users = [{ id: 3, name: 'Nadia', renter_id: 9 }]
  store.property_documents = []
  store.tenant_documents = []
})

describe('DocumentsView property and tenant documents', () => {
  it('seeds both selectors and loads their lists', async () => {
    const wrapper = render()
    await flushPromises()

    const selects = wrapper.findAll('select')
    expect(selects[1].element.value).toBe('2')
    expect(selects[2].element.value).toBe('9')
    expect(store.loadPropertyDocuments).toHaveBeenCalledWith(2)
    expect(store.loadTenantDocuments).toHaveBeenCalledWith(9)
  })

  it('uploads a property document with the pinned multipart field', async () => {
    const wrapper = render()
    await flushPromises()
    const file = new File(['pdf'], 'deed.pdf', { type: 'application/pdf' })
    await wrapper.vm.uploadDocument('property', { target: { files: [file], value: 'deed.pdf' } })
    await flushPromises()

    expect(store.uploadPropertyDocument).toHaveBeenCalledOnce()
    const [id, form] = store.uploadPropertyDocument.mock.calls[0]
    expect(id).toBe(2)
    expect(form.get('file')).toBe(file)
  })

  it('opens the signed tenant document URL', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.vm.downloadDocument('tenant', { id: 5 })
    await flushPromises()

    expect(store.tenantDocumentDownload).toHaveBeenCalledWith(9, 5)
    expect(openSignedUrl).toHaveBeenCalledWith('https://signed.example/tenant')
  })
})
