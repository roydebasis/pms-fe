import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const properties = { list: vi.fn(), update: vi.fn(), remove: vi.fn() }
const units = { update: vi.fn(), remove: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { properties, units } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  properties.list.mockResolvedValue({ data: [], meta: {}, links: {} })
  properties.update.mockResolvedValue({})
  properties.remove.mockResolvedValue({})
  units.update.mockResolvedValue({})
  units.remove.mockResolvedValue({})
})

describe('property and unit mutations', () => {
  it('updates a property with pinned fields and reloads', async () => {
    const store = useAppStore()
    await store.updateProperty(2, { name: 'Maple', type: 'residential', address_line_1: '12 Main', city: 'Dhaka', country: 'BD' })

    expect(properties.update).toHaveBeenCalledWith(2, expect.objectContaining({ name: 'Maple', address_line_1: '12 Main' }))
    expect(properties.list).toHaveBeenCalled()
  })

  it('deletes a property and reloads', async () => {
    const store = useAppStore()
    await store.deleteProperty(2)
    expect(properties.remove).toHaveBeenCalledWith(2)
    expect(properties.list).toHaveBeenCalled()
  })

  it('updates a unit with pinned fields and reloads', async () => {
    const store = useAppStore()
    await store.updateUnit(5, {
      property_id: 2, unit_number: 'A1', type: 'flat', floor: '1',
      bedrooms: 2, bathrooms: 1, square_feet: 850, base_rent: 2500, status: 'vacant',
    })

    expect(units.update).toHaveBeenCalledWith(5, expect.objectContaining({
      property_id: 2, unit_number: 'A1', square_feet: 850, base_rent: 2500, status: 'vacant',
    }))
    expect(properties.list).toHaveBeenCalled()
  })

  it('deletes a unit and reloads', async () => {
    const store = useAppStore()
    await store.deleteUnit(5)
    expect(units.remove).toHaveBeenCalledWith(5)
    expect(properties.list).toHaveBeenCalled()
  })
})
