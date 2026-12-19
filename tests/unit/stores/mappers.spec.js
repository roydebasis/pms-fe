import { describe, expect, it } from 'vitest'
import {
  mapCharge,
  mapDashboardSummary,
  mapExpense,
  mapIdentityDocument,
  mapLease,
  mapMaintenanceRequest,
  mapNotification,
  mapPayment,
  mapProposal,
  mapProperty,
  mapRole,
  mapTenant,
  mapUnit,
  mapUser,
} from '@zoniq/shared/stores/mappers'

describe('DTO mappers', () => {
  it('maps a property with nested units into the legacy shape', () => {
    const result = mapProperty({
      id: 4, name: 'Maple', type: 'Apartment', address_line_1: '12 Main', address_line_2: 'Suite 2',
      city: 'Dhaka', state: 'Dhaka', postal_code: '1000', country: 'BD', occupancy_rate: 75,
      units: [{ id: 9, property_id: 4, unit_number: 'A1', square_feet: '900', base_rent: '25000.00', status: 'occupied' }],
    }, 1)

    expect(result).toMatchObject({
      id: 4, organization_id: 1, address: '12 Main, Suite 2', city: 'Dhaka',
      units: [{ id: 9, sqft: 900, base_rent: 25000, status: 'occupied' }],
    })
  })

  it('maps a lease bundle into lease, user and lease_tenant rows', () => {
    const result = mapLease({
      id: 3, unit_id: 9, start_date: '2026-01-01T00:00:00+00:00', monthly_rent: '25000.00',
      status: 'active', tenants: [{ id: 5, name: 'Alex', email: 'a@example.com' }],
    }, 1)

    expect(result.lease).toMatchObject({ id: 3, monthly_rent: 25000, start_date: '2026-01-01' })
    expect(result.users).toMatchObject([{ id: 5, role: 'tenant', organization_id: 1 }])
    expect(result.leaseTenants).toEqual([{ lease_id: 3, user_id: 5, is_primary: true }])
  })

  it('maps money strings to numbers and succeeded payments to completed', () => {
    expect(mapCharge({ id: 1, lease_id: 3, amount_due: '100.50', total_due: '110.50' }))
      .toMatchObject({ amount_due: 100.5, total_due: 110.5, currency: 'BDT' })
    expect(mapPayment({ id: 2, amount: '99.00', status: 'succeeded', created_at: '2026-11-01T10:00:00+00:00' }))
      .toMatchObject({ amount: 99, status: 'completed', paid_at: '2026-11-01' })
  })

  it('maps proposals, maintenance, expenses, users and roles', () => {
    expect(mapProposal({ id: 1, lease_id: 2, proposed_rent: '300.00', approved_rent: null }))
      .toMatchObject({ proposed_rent: 300, approved_rent: null, status: 'pending' })
    expect(mapMaintenanceRequest({ id: 2, unit_id: 4, title: 'Leak', priority: 'emergency' }))
      .toMatchObject({ unit_id: 4, priority: 'emergency' })
    expect(mapExpense({ id: 3, amount: '42.00', spent_at: '2026-11-02' }, 1))
      .toMatchObject({ amount: 42, spent_at: '2026-11-02', organization_id: 1 })
    expect(mapUser({ id: 4, name: 'A', email: 'a@b.com', roles: [{ id: 2, name: 'manager' }] }, 1))
      .toMatchObject({ role: 'manager', organization_id: 1 })
    expect(mapRole({ id: 5, name: 'Manager', is_system: false, permissions: { 7: 'users.view' } }, 1, [{ id: 7, name: 'users.view' }]))
      .toMatchObject({
        role: { id: 5, organization_id: 1 },
        roleHasPermission: [{ role_id: 5, permission_id: 7 }],
      })
  })

  it('maps notifications and tenant data', () => {
    expect(mapNotification({ id: 1, type: 'rent_due', data: { title: 'Due' }, read_at: null, created_at: '2026-11-01' }))
      .toMatchObject({ title: 'Due', read_at: null })
    expect(mapTenant({ id: 8, name: 'T', email: 't@e.com' }, 1))
      .toMatchObject({ role: 'tenant', organization_id: 1 })
    expect(mapUnit({ id: 9, property_id: 1, unit_number: 'A', square_feet: 500, base_rent: '10.00' }))
      .toMatchObject({ sqft: 500, base_rent: 10 })
  })

  it('maps identity-document metadata with nullable fields and integer size', () => {
    expect(mapIdentityDocument({
      original_name: 'nid.pdf', mime: 'application/pdf', size: 1048576,
      uploaded_at: '2026-12-18T09:30:00+00:00',
    })).toEqual({
      original_name: 'nid.pdf', mime: 'application/pdf', size: 1048576,
      uploaded_at: '2026-12-18',
    })

    // The pin allows every metadata field to be null; `size` is no longer a string.
    expect(mapIdentityDocument({
      original_name: null, mime: null, size: null, uploaded_at: null,
    })).toEqual({ original_name: null, mime: null, size: null, uploaded_at: null })
    expect(mapIdentityDocument(null)).toEqual({
      original_name: null, mime: null, size: null, uploaded_at: null,
    })
  })

  it('maps F-36 summary, preserving null sections', () => {
    const result = mapDashboardSummary({
      currency: 'BDT', period: { from: '2026-11-01', to: '2026-11-30' },
      kpis: {
        total_properties: 4, total_units: 40, occupied_units: 31, occupancy_rate: 77.5,
        active_leases: 31, rent_collected_this_month: '725000.00', outstanding_dues: '143000.00',
        overdue_charges: 7,
      },
      rent_approval_queue: null, recent_payments: [], activity_feed: null, maintenance_watchlist: [],
    })
    expect(result).toMatchObject({ currency: 'BDT', kpis: { total_properties: 4 } })
    expect(result.rent_approval_queue).toBeNull()
    expect(result.maintenance_watchlist).toEqual([])
  })
})
