import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const rentCharges = { list: vi.fn(), create: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { rentCharges } }))

const { useAppStore } = await import('@/stores/app')

const dto = {
  id: 1, lease_id: 3, period_start: '2026-12-01', period_end: '2026-12-31',
  due_date: '2026-12-10', amount_due: '25000.00', amount_paid: '0.00', currency: 'BDT',
  vat_rate: '0.00', vat_amount: '0.00', total_due: '25000.00', late_fee_applied: '0.00',
  status: 'pending',
  lease: { id: 3, status: 'active' },
  unit: { id: 5, unit_number: 'A1', property_id: 2 },
  property: { id: 2, name: 'Maple' },
  tenant: { id: 4, name: 'Alex', email: 'a@example.com', phone: null },
  payment: null,
}

const page = (items = [dto]) => ({
  data: items,
  meta: { current_page: 1, last_page: 1, per_page: 20, total: items.length },
  links: {},
})

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  rentCharges.list.mockResolvedValue(page())
  rentCharges.create.mockResolvedValue({})
})

describe('staff rent-charge list', () => {
  it('loads charges through the pinned GET and maps nested relations', async () => {
    const store = useAppStore()
    const result = await store.loadRentCharges({ status: 'pending', page: 1 })

    expect(rentCharges.list).toHaveBeenCalledWith({ status: 'pending', page: 1 })
    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({
      id: 1, amount_due: 25000, status: 'pending',
      lease: { id: 3, status: 'active' },
      unit: { unit_number: 'A1' },
      property: { name: 'Maple' },
      tenant: { name: 'Alex' },
    })
    expect(store.isLoaded('rentCharges')).toBe(true)
    expect(store.apiMeta('rentCharges').total).toBe(1)
  })

  it('passes every kept filter as a pinned query param', async () => {
    const store = useAppStore()
    await store.loadRentCharges({
      q: 'alex', status: 'overdue', resident: 'alex', property_id: 2,
      due_from: '2026-12-01T00:00:00Z', due_to: '2026-12-31T23:59:59Z',
      amount_min: 100, amount_max: 500, preset: 'this_month', page: 2,
    })

    expect(rentCharges.list).toHaveBeenCalledWith(expect.objectContaining({
      q: 'alex', status: 'overdue', resident: 'alex', property_id: 2,
      due_from: '2026-12-01T00:00:00Z', due_to: '2026-12-31T23:59:59Z',
      amount_min: 100, amount_max: 500, preset: 'this_month', page: 2,
    }))
  })

  it('creates a charge and reloads the list', async () => {
    const store = useAppStore()
    const payload = {
      lease_id: 3, period_start: '2026-12-01T00:00:00Z', period_end: '2026-12-31T00:00:00Z',
      due_date: '2026-12-10T00:00:00Z', amount_due: 25000,
    }
    await store.createRentCharge(payload)

    expect(rentCharges.create).toHaveBeenCalledWith(payload)
    expect(rentCharges.list).toHaveBeenCalled()
  })

  it('derives joined view rows from the API DTOs', async () => {
    const store = useAppStore()
    await store.loadRentCharges({ page: 1 })
    expect(store.chargesDetailed[0]).toMatchObject({
      unit: { unit_number: 'A1' }, property: { name: 'Maple' }, tenant: { name: 'Alex' },
    })
  })
})
