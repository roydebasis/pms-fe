import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const property = {
  id: 2, name: 'Maple', city: 'Dhaka', address: '12 Main', type: 'residential', country: 'BD',
  unitCount: 3, occupiedCount: 2, vacantCount: 1, occupancy: 67, monthlyRent: 5000,
  acquired_at: '2026-01-01',
}
const unit = {
  id: 5, property_id: 2, unit_number: 'A1', base_rent: 2500, bedrooms: 2, bathrooms: 1,
  sqft: 850, type: 'flat', floor: '1', status: 'vacant',
  property: { name: 'Maple' }, tenant: null, lease: null, openRequests: 0,
}

const store = {
  properties: [property],
  propertiesWithStats: [property],
  orgProperties: [{ id: 2, name: 'Maple' }],
  unitsDetailed: [unit],
  orgUnits: [unit],
  maintenanceDetailed: [],
  currentOrganization: { name: 'Acme' },
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  apiMeta: vi.fn(() => null),
  propertyById: vi.fn(() => property),
  loadProperties: vi.fn().mockResolvedValue([]),
  createProperty: vi.fn().mockResolvedValue({}),
  updateProperty: vi.fn().mockResolvedValue({}),
  deleteProperty: vi.fn().mockResolvedValue({}),
  createUnit: vi.fn().mockResolvedValue({}),
  updateUnit: vi.fn().mockResolvedValue({}),
  deleteUnit: vi.fn().mockResolvedValue({}),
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

const { default: PropertiesView } = await import('@/views/PropertiesView.vue')
const { default: UnitsView } = await import('@/views/UnitsView.vue')

const stubs = {
  PageState: { template: '<div />' },
  PaginationBar: { template: '<div />' },
  StatCard: { template: '<div />' },
  StatusBadge: { template: '<div />' },
  DetailDrawer: { template: '<div class="drawer"><slot /><slot name="footer" /></div>' },
  BaseModal: {
    props: ['open'],
    template: '<div class="modal" v-if="open"><slot /><slot name="footer" /></div>',
  },
}

function render(View) {
  return mount(View, { global: { stubs } })
}

beforeEach(() => {
  vi.clearAllMocks()
  window.confirm = vi.fn(() => true)
})

describe('property edit and delete', () => {
  it('edits a property with pinned fields', async () => {
    const wrapper = render(PropertiesView)
    await flushPromises()
    await wrapper.find('.property-card').trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'properties.editProperty').trigger('click')
    await flushPromises()

    const modal = wrapper.find('.modal')
    const inputs = modal.findAll('input')
    await inputs[0].setValue('Maple Updated')
    await modal.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.updateProperty).toHaveBeenCalledWith(2, expect.objectContaining({
      name: 'Maple Updated', city: 'Dhaka', country: 'BD',
    }))
  })

  it('deletes a property after confirmation', async () => {
    const wrapper = render(PropertiesView)
    await flushPromises()
    await wrapper.find('.property-card').trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'properties.deleteProperty').trigger('click')
    await flushPromises()

    expect(store.deleteProperty).toHaveBeenCalledWith(2)
  })
})

describe('unit edit and delete', () => {
  it('edits a unit with pinned fields', async () => {
    const wrapper = render(UnitsView)
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'units.editUnit').trigger('click')
    await flushPromises()

    const modal = wrapper.find('.modal')
    const numberInput = modal.findAll('input').find((i) => i.element.value === 'A1')
    await numberInput.setValue('A2')
    await modal.findAll('button').find((b) => b.text() === 'common.save').trigger('click')
    await flushPromises()

    expect(store.updateUnit).toHaveBeenCalledWith(5, expect.objectContaining({
      unit_number: 'A2', square_feet: 850, base_rent: 2500, status: 'vacant',
    }))
  })

  it('deletes a unit after confirmation', async () => {
    const wrapper = render(UnitsView)
    await flushPromises()
    await wrapper.find('tbody tr').trigger('click')
    await flushPromises()
    await wrapper.findAll('.drawer button').find((b) => b.text() === 'units.deleteUnit').trigger('click')
    await flushPromises()

    expect(store.deleteUnit).toHaveBeenCalledWith(5)
  })
})
