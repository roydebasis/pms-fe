import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { reactive, ref } from 'vue'

const store = reactive({
  orgLeases: [{ id: 7 }],
  occupants: [{ id: 1, lease_id: 7, name: 'Nadia', phone: '01700000001', email: '', identity_document_type: 'nid' }],
  guarantors: [{ id: 2, lease_id: 7, name: 'Karim', phone: '01700000002', email: '', portal_access: false }],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  loadLeases: vi.fn().mockResolvedValue([]),
  loadOccupants: vi.fn().mockResolvedValue([]),
  loadGuarantors: vi.fn().mockResolvedValue([]),
  loadOccupantDocument: vi.fn().mockResolvedValue({ occupant_id: '1', document_type: 'nid', document_number: '12345', document_url: 'https://signed.test/doc' }),
  uploadOccupantDocument: vi.fn().mockResolvedValue({ occupant_id: '1', document_url: 'https://signed.test/doc' }),
  createOccupant: vi.fn().mockResolvedValue({}),
  updateOccupant: vi.fn().mockResolvedValue({}),
  removeOccupant: vi.fn().mockResolvedValue({}),
  createGuarantor: vi.fn().mockResolvedValue({}),
  updateGuarantor: vi.fn().mockResolvedValue({}),
  removeGuarantor: vi.fn().mockResolvedValue({}),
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
vi.mock('@/composables/useAuth', () => ({ currentUser: ref(null) }))
vi.mock('@zoniq/shared/api/signedUrl', () => ({
  openFreshSignedUrl: vi.fn(async (url, refresh) => {
    if (refresh) await refresh()
    window.open(url, '_blank', 'noopener')
    return true
  }),
}))

const { default: LeasePeopleView } = await import('@/views/LeasePeopleView.vue')

function render() {
  return mount(LeasePeopleView, {
    global: {
      stubs: {
        PageState: { template: '<div />' },
        BaseModal: { template: '<div class="modal"><slot /><slot name="footer" /></div>' },
        DetailDrawer: { template: '<div><slot /><slot name="footer" /></div>' },
      },
    },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  store.orgLeases = [{ id: 7 }]
  store.occupants = [{ id: 1, lease_id: 7, name: 'Nadia', phone: '01700000001', email: '', identity_document_type: 'nid' }]
  store.guarantors = [{ id: 2, lease_id: 7, name: 'Karim', phone: '01700000002', email: '', portal_access: false }]
})

describe('LeasePeopleView', () => {
  it('seeds the lease selector and loads both people lists', async () => {
    const wrapper = render()
    await flushPromises()

    expect(wrapper.find('select').element.value).toBe('7')
    expect(store.loadOccupants).toHaveBeenCalledWith(7)
    expect(store.loadGuarantors).toHaveBeenCalledWith(7)
    expect(wrapper.text()).toContain('Nadia')
  })

  it('loads occupant document metadata when the detail drawer opens', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()

    expect(store.loadOccupantDocument).toHaveBeenCalledWith(7, 1)
    expect(wrapper.text()).toContain('leasePeople.documentTitle')
    expect(wrapper.text()).toContain('12345')
  })

  it('switches to guarantors and shows portal access', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text() === 'leasePeople.guarantors').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Karim')
    expect(wrapper.text()).toContain('leasePeople.portalNo')
  })

  it('posts the pinned occupant payload without organization_id', async () => {
    const wrapper = render()
    await flushPromises()
    await wrapper.findAll('button').find((b) => b.text() === 'leasePeople.addOccupant').trigger('click')
    const inputs = wrapper.findAll('.modal input')
    await inputs[0].setValue('New Person')
    await inputs[1].setValue('01700000009')
    await wrapper.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.createOccupant).toHaveBeenCalledWith(7, expect.objectContaining({
      name: 'New Person', phone: '01700000009',
    }))
    expect(store.createOccupant).toHaveBeenCalledWith(7, expect.not.objectContaining({ organization_id: expect.anything() }))
  })

  it('uploads and opens an occupant document from the drawer', async () => {
    const open = vi.fn()
    vi.stubGlobal('window', { ...globalThis.window, open })
    const wrapper = render()
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()

    const file = new File(['pdf'], 'doc.pdf', { type: 'application/pdf' })
    const input = wrapper.find('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    await flushPromises()

    expect(store.uploadOccupantDocument).toHaveBeenCalledWith(7, 1, expect.any(FormData))
    expect(wrapper.text()).toContain('leasePeople.documentDownload')
    await wrapper.findAll('button').find((b) => b.text().includes('leasePeople.documentDownload')).trigger('click')
    expect(open).toHaveBeenCalledWith('https://signed.test/doc', '_blank', 'noopener')
    vi.unstubAllGlobals()
  })
})
