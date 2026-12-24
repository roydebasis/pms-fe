// API DTO -> legacy store entity shape. Views and getters keep their existing
// field names; raw API values are never mutated. Money arrives as a decimal
// string and is converted to a number here only for local arithmetic — display
// formatting still lives in src/utils/format.js.

const num = (value, fallback = 0) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const nullableNum = (value) => (value === null || value === undefined || value === '' ? null : num(value))

// The pinned schema types `permissions` as a generic object, while the API
// returns a list of names. Accept both shapes without inventing fields.
export function permissionList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => (typeof item === 'string' ? item : item?.name)).filter(Boolean)
  }
  if (value && typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => (typeof item === 'string' ? item : (item?.name ?? key)))
      .filter(Boolean)
  }
  return []
}

const dateOnly = (value) => (typeof value === 'string' ? value.slice(0, 10) : value ?? null)

const addressOf = (dto) =>
  [dto?.address_line_1, dto?.address_line_2].filter(Boolean).join(', ')

export function mapUnit(dto) {
  return {
    id: dto.id,
    property_id: dto.property_id,
    unit_number: dto.unit_number,
    type: dto.type ?? null,
    floor: dto.floor ?? null,
    bedrooms: num(dto.bedrooms, 1),
    bathrooms: num(dto.bathrooms, 1),
    sqft: num(dto.square_feet),
    base_rent: num(dto.base_rent),
    status: dto.status ?? 'vacant',
    vacant_since: dateOnly(dto.vacant_since),
  }
}

export function mapProperty(dto, organizationId) {
  return {
    id: dto.id,
    organization_id: organizationId,
    name: dto.name,
    type: dto.type,
    address: addressOf(dto),
    city: dto.city ?? '',
    state: dto.state ?? '',
    postal_code: dto.postal_code ?? '',
    country: dto.country ?? '',
    acquired_at: dateOnly(dto.acquired_at),
    occupancy_rate: num(dto.occupancy_rate),
    units: (dto.units ?? []).map(mapUnit),
  }
}

// LeaseResource includes `unit` and `tenants`; the legacy store keeps those as
// separate arrays, so one DTO produces several entities.
export function mapLease(dto, organizationId) {
  const tenants = Array.isArray(dto.tenants) ? dto.tenants : []
  return {
    lease: {
      id: dto.id,
      unit_id: dto.unit_id,
      start_date: dateOnly(dto.start_date),
      end_date: dateOnly(dto.end_date),
      monthly_rent: num(dto.monthly_rent),
      security_deposit: num(dto.security_deposit),
      status: dto.status ?? 'active',
      rent_increment_mode: dto.rent_increment_mode ?? null,
      next_increment_due_date: dateOnly(dto.next_increment_due_date),
    },
    unit: dto.unit ? mapUnit(dto.unit) : null,
    users: tenants.map((tenant) => mapTenant(tenant, organizationId)),
    leaseTenants: tenants.map((tenant, index) => ({
      lease_id: dto.id,
      user_id: tenant.id,
      is_primary: tenant.is_primary ?? index === 0,
    })),
  }
}

export function mapTenant(dto, organizationId) {
  return {
    id: dto.id,
    organization_id: organizationId,
    name: dto.name,
    email: dto.email ?? '',
    phone: dto.phone ?? '',
    emergency_contact: dto.emergency_contact ?? null,
    role: 'tenant',
    status: dto.status ?? 'active',
    avatar_color: null,
  }
}

// OccupantResource.identity_document: the pinned schema allows every metadata
// field to be null and types `size` as integer|null (previously string). Keep
// those values as-is — do not coerce `size` to a string or fill nulls here;
// display fallbacks belong in the view via i18n.
export function mapIdentityDocument(dto) {
  return {
    original_name: dto?.original_name ?? null,
    mime: dto?.mime ?? null,
    size: dto?.size ?? null,
    uploaded_at: dateOnly(dto?.uploaded_at),
  }
}

export function mapCharge(dto) {
  return {
    id: dto.id,
    lease_id: dto.lease_id,
    period_start: dateOnly(dto.period_start),
    period_end: dateOnly(dto.period_end),
    due_date: dateOnly(dto.due_date),
    amount_due: num(dto.amount_due),
    amount_paid: num(dto.amount_paid),
    currency: dto.currency ?? 'BDT',
    vat_rate: num(dto.vat_rate),
    vat_amount: num(dto.vat_amount),
    total_due: num(dto.total_due ?? dto.amount_due),
    late_fee_applied: num(dto.late_fee_applied),
    status: dto.status ?? 'pending',
  }
}

// The pinned RentChargeResource now includes lease/unit/property/tenant/payment.
// Keep them on the mapped charge so views need no client-side joins.
export function mapRentCharge(dto) {
  return {
    ...mapCharge(dto),
    lease: dto.lease ? { id: dto.lease.id, status: dto.lease.status } : null,
    unit: dto.unit ? mapUnit(dto.unit) : null,
    property: dto.property ? { id: dto.property.id, name: dto.property.name } : null,
    tenant: dto.tenant ? {
      id: dto.tenant.id ?? null,
      name: dto.tenant.name ?? null,
      email: dto.tenant.email ?? null,
      phone: dto.tenant.phone ?? null,
    } : null,
    payment: dto.payment ? {
      id: dto.payment.id,
      amount: num(dto.payment.amount),
      currency: dto.payment.currency ?? 'BDT',
      status: dto.payment.status ?? '',
      paid_at: dateOnly(dto.payment.paid_at),
    } : null,
  }
}

export function mapPayment(dto) {
  return {
    id: dto.id,
    rent_charge_id: dto.rent_charge_id ?? null,
    lease_id: dto.lease_id ?? null,
    amount: num(dto.amount),
    currency: dto.currency ?? 'BDT',
    method: dto.method ?? '',
    status: dto.status === 'succeeded' ? 'completed' : (dto.status ?? 'pending'),
    paid_at: dateOnly(dto.paid_at ?? dto.created_at),
    paid_by_user_id: dto.paid_by_user_id ?? null,
    paid_by_tenant_id: dto.paid_by_tenant_id ?? null,
  }
}

export function mapProposal(dto) {
  return {
    id: dto.id,
    lease_id: dto.lease_id,
    proposed_rent: num(dto.proposed_rent),
    approved_rent: nullableNum(dto.approved_rent),
    status: dto.status ?? 'pending',
    created_at: dateOnly(dto.created_at),
    decided_at: dateOnly(dto.decided_at),
    note: dto.note ?? null,
  }
}

export function mapMaintenanceRequest(dto) {
  return {
    id: dto.id,
    unit_id: dto.unit_id ?? dto.unit?.id ?? null,
    title: dto.title,
    description: dto.description ?? '',
    priority: dto.priority ?? 'medium',
    status: dto.status ?? 'open',
    created_by: dto.created_by ?? null,
    created_at: dateOnly(dto.created_at),
    assigned_to: dto.assigned_to ?? null,
    sla_due_at: dto.sla_due_at ?? null,
  }
}

export function mapUser(dto, organizationId) {
  const roles = permissionList(dto.roles)
  return {
    id: dto.id,
    organization_id: organizationId,
    name: dto.name,
    email: dto.email,
    phone: dto.phone ?? '',
    is_platform_admin: false,
    role: roles[0] ?? null,
    status: dto.status ?? 'active',
    avatar_color: null,
    avatar_path: dto.avatar_path ?? null,
  }
}

// RoleResource carries permission names; the store keeps numeric ids in
// role_has_permission, resolved against the catalogue from the API.
export function mapRole(dto, organizationId, permissionCatalogue = []) {
  const names = permissionList(dto.permissions)
  const byName = new Map(permissionCatalogue.map((permission) => [permission.name, permission.id]))
  return {
    role: {
      id: dto.id,
      organization_id: organizationId,
      name: dto.name,
      is_system: Boolean(dto.is_system),
      description: '',
    },
    roleHasPermission: names.map((name) => ({
      role_id: dto.id,
      permission_id: byName.get(name) ?? name,
    })),
  }
}

export function mapExpense(dto, organizationId) {
  return {
    id: dto.id,
    organization_id: organizationId,
    property_id: dto.property_id ?? null,
    category: dto.category ?? 'other',
    amount: num(dto.amount),
    spent_at: dateOnly(dto.spent_at),
    vendor: dto.vendor ?? '',
    note: dto.note ?? '',
  }
}

export function mapNotification(dto) {
  const data = dto.data && typeof dto.data === 'object' ? dto.data : {}
  return {
    id: dto.id,
    type: dto.type ?? 'notification',
    data: dto.data ?? {},
    title: data.title ?? '',
    body: data.body ?? data.message ?? '',
    read_at: dto.read_at ?? null,
    created_at: dto.created_at ?? null,
  }
}

// F-36 summary: keep the server's period/currency and permission-gated
// sections. A null section means "not permitted", [] means "permitted but empty".
export function mapDashboardSummary(dto) {
  return {
    currency: dto.currency ?? 'BDT',
    period: dto.period ?? null,
    kpis: {
      total_properties: num(dto.kpis?.total_properties),
      total_units: num(dto.kpis?.total_units),
      occupied_units: num(dto.kpis?.occupied_units),
      occupancy_rate: num(dto.kpis?.occupancy_rate),
      active_leases: num(dto.kpis?.active_leases),
      rent_collected_this_month: dto.kpis?.rent_collected_this_month ?? '0.00',
      outstanding_dues: dto.kpis?.outstanding_dues ?? '0.00',
      overdue_charges: num(dto.kpis?.overdue_charges),
    },
    rent_approval_queue: dto.rent_approval_queue ?? null,
    recent_payments: dto.recent_payments ?? null,
    activity_feed: dto.activity_feed ?? null,
    maintenance_watchlist: dto.maintenance_watchlist ?? null,
  }
}
