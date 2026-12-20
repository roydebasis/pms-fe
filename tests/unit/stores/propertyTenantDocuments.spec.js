import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const documents = {
  propertyDocuments: vi.fn(),
  uploadPropertyDocument: vi.fn(),
  downloadPropertyDocument: vi.fn(),
  tenantDocuments: vi.fn(),
  uploadTenantDocument: vi.fn(),
  downloadTenantDocument: vi.fn(),
}

vi.mock('@zoniq/shared/api', () => ({ staffResources: { documents } }))

const { useAppStore } = await import('@/stores/app')

const docs = [{ id: 5, name: 'deed.pdf', category: 'deed', visibility: 'staff_only', uploaded_at: '2026-12-01' }]

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  documents.propertyDocuments.mockResolvedValue({ data: docs, meta: {}, links: {} })
  documents.tenantDocuments.mockResolvedValue({ data: docs, meta: {}, links: {} })
  documents.uploadPropertyDocument.mockResolvedValue({})
  documents.uploadTenantDocument.mockResolvedValue({})
  documents.downloadPropertyDocument.mockResolvedValue({ url: 'https://signed.example/property' })
  documents.downloadTenantDocument.mockResolvedValue({ url: 'https://signed.example/tenant' })
})

describe('property and tenant document actions', () => {
  it('loads property documents through the pinned property path', async () => {
    const store = useAppStore()
    store.activeOrganizationId = 1
    expect(await store.loadPropertyDocuments(7)).toEqual(docs)
    expect(documents.propertyDocuments).toHaveBeenCalledWith(7)
    expect(store.isLoaded('propertyDocuments')).toBe(true)
  })

  it('loads tenant documents with the active organization id', async () => {
    const store = useAppStore()
    store.activeOrganizationId = 1
    expect(await store.loadTenantDocuments(9)).toEqual(docs)
    expect(documents.tenantDocuments).toHaveBeenCalledWith(1, 9)
    expect(store.isLoaded('tenantDocuments')).toBe(true)
  })

  it('uploads multipart files and reloads each list', async () => {
    const store = useAppStore()
    store.activeOrganizationId = 1
    const form = new FormData()
    form.append('file', new Blob(['x']), 'doc.pdf')

    await store.uploadPropertyDocument(7, form)
    await store.uploadTenantDocument(9, form)

    expect(documents.uploadPropertyDocument).toHaveBeenCalledWith(7, form)
    expect(documents.uploadTenantDocument).toHaveBeenCalledWith(1, 9, form)
    expect(documents.propertyDocuments).toHaveBeenCalledWith(7)
    expect(documents.tenantDocuments).toHaveBeenCalledWith(1, 9)
  })

  it('reads signed download URLs from each pinned path', async () => {
    const store = useAppStore()
    store.activeOrganizationId = 1
    expect(await store.propertyDocumentDownload(7, 5)).toEqual({ url: 'https://signed.example/property' })
    expect(await store.tenantDocumentDownload(9, 5)).toEqual({ url: 'https://signed.example/tenant' })
    expect(documents.downloadPropertyDocument).toHaveBeenCalledWith(7, 5)
    expect(documents.downloadTenantDocument).toHaveBeenCalledWith(1, 9, 5)
  })
})
