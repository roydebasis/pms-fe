import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'

const store = reactive({
  leases: [{ id: 7 }],
  loadLeases: vi.fn().mockResolvedValue([]),
  loadOccupantIdentity: vi.fn(),
  loadIdentityDocument: vi.fn(),
  uploadIdentityDocument: vi.fn().mockResolvedValue({}),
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

const { default: IdentityDocumentsView } = await import('@/views/IdentityDocumentsView.vue')

function render() {
  return mount(IdentityDocumentsView, { global: { stubs: { PageState: { template: '<div />' } } } })
}

async function loadFor(wrapper) {
  // Leases arrive asynchronously; the selector must seed itself from them.
  store.leases = [{ id: 7 }]
  await wrapper.vm.$nextTick()
  expect(wrapper.find('select').element.value).toBe('7')
  await wrapper.find('input[type="number"]').setValue('4')
  await wrapper.findAll('button').find((b) => b.text() === 'common.details').trigger('click')
  await flushPromises()
}

beforeEach(() => {
  vi.clearAllMocks()
  store.leases = []
  store.loadLeases.mockResolvedValue([])
  store.loadIdentityDocument.mockResolvedValue({ url: 'https://signed.example/doc' })
  store.loadOccupantIdentity.mockResolvedValue({
    original_name: 'nid.pdf', mime: 'application/pdf', size: 2048, uploaded_at: '2026-12-18',
  })
})

describe('IdentityDocumentsView', () => {
  it('loads occupant metadata from the pinned occupant endpoint plus a signed URL', async () => {
    const wrapper = render()
    await flushPromises()
    await loadFor(wrapper)

    expect(store.loadOccupantIdentity).toHaveBeenCalledWith(7, 4)
    expect(store.loadIdentityDocument).toHaveBeenCalledWith(7, 4)
    expect(wrapper.text()).toContain('nid.pdf')
    expect(wrapper.text()).toContain('application/pdf')
    expect(wrapper.text()).toContain('2026-12-18')
    expect(wrapper.findAll('button').find((b) => b.text() === 'identityDocuments.download').attributes('disabled'))
      .toBeUndefined()
  })

  it('shows translated fallbacks when metadata fields are null and no document exists', async () => {
    store.loadOccupantIdentity.mockResolvedValue({
      original_name: null, mime: null, size: null, uploaded_at: null,
    })
    store.loadIdentityDocument.mockRejectedValueOnce({ status: 404 })

    const wrapper = render()
    await flushPromises()
    await loadFor(wrapper)

    expect(wrapper.text()).toContain('common.notAvailable')
    expect(wrapper.findAll('button').find((b) => b.text() === 'identityDocuments.download').attributes('disabled'))
      .toBeDefined()
  })
})
