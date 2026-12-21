import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const leases = {
  list: vi.fn(),
  listOccupants: vi.fn(),
  listGuarantors: vi.fn(),
  occupantDocument: vi.fn(),
  createOccupant: vi.fn(),
  updateOccupant: vi.fn(),
  removeOccupant: vi.fn(),
  createGuarantor: vi.fn(),
  updateGuarantor: vi.fn(),
  removeGuarantor: vi.fn(),
}

vi.mock('@zoniq/shared/api', () => ({ staffResources: { leases } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  leases.list.mockResolvedValue({ data: [], meta: {}, links: {} })
  leases.listOccupants.mockResolvedValue([{ id: 1, lease_id: 7, name: 'Nadia', phone: '01700000001' }])
  leases.listGuarantors.mockResolvedValue([{ id: 2, lease_id: 7, name: 'Karim', portal_access: false }])
  leases.occupantDocument.mockResolvedValue({ occupant_id: '1', document_type: 'nid', document_number: '12345' })
  for (const fn of [leases.createOccupant, leases.updateOccupant, leases.removeOccupant,
    leases.createGuarantor, leases.updateGuarantor, leases.removeGuarantor]) fn.mockResolvedValue({})
})

describe('lease people store actions', () => {
  it('loads occupants and guarantors through the pinned list endpoints', async () => {
    const store = useAppStore()
    const occupants = await store.loadOccupants(7)
    const guarantors = await store.loadGuarantors(7)

    expect(leases.listOccupants).toHaveBeenCalledWith(7)
    expect(leases.listGuarantors).toHaveBeenCalledWith(7)
    expect(occupants).toEqual([{ id: 1, lease_id: 7, name: 'Nadia', phone: '01700000001' }])
    expect(guarantors).toEqual([{ id: 2, lease_id: 7, name: 'Karim', portal_access: false }])
    expect(store.isLoaded('occupants')).toBe(true)
    expect(store.isLoaded('guarantors')).toBe(true)
  })

  it('reads occupant document metadata from the pinned path', async () => {
    const store = useAppStore()
    expect(await store.loadOccupantDocument(7, 1)).toEqual({
      occupant_id: '1', document_type: 'nid', document_number: '12345',
    })
    expect(leases.occupantDocument).toHaveBeenCalledWith(7, 1)
  })

  it('creates an occupant without sending organization_id and reloads', async () => {
    const store = useAppStore()
    await store.createOccupant(7, {
      name: 'Nadia', phone: '01700000001', mobile: null, email: null, relationship: null,
      identity_document_type: 'nid', date_of_birth: null,
    })

    expect(leases.createOccupant).toHaveBeenCalledWith(7, expect.not.objectContaining({ organization_id: expect.anything() }))
    expect(leases.listOccupants).toHaveBeenCalledWith(7)
  })

  it('uses PUT for occupant and guarantor updates and reloads each list', async () => {
    const store = useAppStore()
    await store.updateOccupant(7, 1, { name: 'Nadia' })
    await store.updateGuarantor(7, 2, { portal_access: true })

    expect(leases.updateOccupant).toHaveBeenCalledWith(7, 1, { name: 'Nadia' })
    expect(leases.updateGuarantor).toHaveBeenCalledWith(7, 2, { portal_access: true })
    expect(leases.listOccupants).toHaveBeenCalledWith(7)
    expect(leases.listGuarantors).toHaveBeenCalledWith(7)
  })

  it('removes a person and reloads the relevant list', async () => {
    const store = useAppStore()
    await store.removeOccupant(7, 1)
    await store.removeGuarantor(7, 2)

    expect(leases.removeOccupant).toHaveBeenCalledWith(7, 1)
    expect(leases.removeGuarantor).toHaveBeenCalledWith(7, 2)
  })
})
