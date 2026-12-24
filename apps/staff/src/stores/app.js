import { defineStore } from 'pinia'
import { hydrateSessionFromApi } from '@/composables/useAuth'
import { i18n } from '@zoniq/shared/i18n'
import { staffResources } from '@zoniq/shared/api'
import { setDisplayCurrency } from '@zoniq/shared/utils/format'
import {
  mapCharge,
  mapDashboardSummary,
  mapExpense,
  mapIdentityDocument,
  mapLease,
  mapMaintenanceRequest,
  mapNotification,
  mapPayment,
  permissionList,
  mapProposal,
  mapProperty,
  mapRentCharge,
  mapRole,
  mapTenant,
  mapUnit,
  mapUser,
} from '@zoniq/shared/stores/mappers'

const dateOnlyLocal = (value) => (typeof value === 'string' ? value.slice(0, 10) : '')

// Live-only: all domain data comes from the API. State starts empty and is
// populated by load* actions; nothing is persisted to localStorage.
function createInitialState() {
  return {
    organizations: [],
    users: [],
    properties: [],
    units: [],
    leases: [],
    lease_tenants: [],
    lease_rent_revisions: [],
    occupants: [],
    guarantors: [],
    rent_increment_proposals: [],
    rent_charges: [],
    payments: [],
    refunds: [],
    maintenance_requests: [],
    maintenance_request_comments: [],
    roles: [],
    permissions: [],
    model_has_role: [],
    role_has_permission: [],
    personal_access_tokens: [],
    vacant_units: [],
    lease_documents: [],
    property_documents: [],
    tenant_documents: [],
    document_categories: [],
    payment_methods: [],
    expenses: [],
    notifications: [],
    invitations: [],
    notification_preferences: null,
    audit_events: [],
    report: null,
    activeOrganizationId: null,
    api: createApiState(),
  }
}

function createApiState() {
  return {
    loaded: {},
    loading: {},
    error: {},
    meta: {},
    links: {},
    dashboard: null,
  }
}

// Follow ?page= until the last page; the API pins 20 items per page.
async function fetchAllResources(listFn) {
  const first = await listFn(1)
  const items = Array.isArray(first) ? [...first] : [...(first?.data ?? [])]
  const lastPage = first?.meta?.last_page ?? 1
  for (let page = 2; page <= lastPage; page += 1) {
    const next = await listFn(page)
    items.push(...(Array.isArray(next) ? next : (next?.data ?? [])))
  }
  return { items, meta: first?.meta ?? null, links: first?.links ?? null }
}

export const useAppStore = defineStore('app', {
  state: createInitialState,

  getters: {
    isLoaded: (state) => (resource) => Boolean(state.api.loaded[resource]),
    isLoading: (state) => (resource) => Boolean(state.api.loading[resource]),
    apiError: (state) => (resource) => state.api.error[resource] ?? null,
    apiMeta: (state) => (resource) => state.api.meta[resource] ?? null,
    apiLinks: (state) => (resource) => state.api.links[resource] ?? null,
    currentOrganization(state) {
      return state.organizations.find((o) => o.id === state.activeOrganizationId)
        || state.organizations[0]
        || null
    },
    organizationsList(state) {
      return state.organizations
    },
    orgUsers(state) {
      return state.users.filter((u) => u.organization_id === state.activeOrganizationId)
    },
    orgInvitations(state) {
      return state.invitations.filter((i) => i.organization_id === state.activeOrganizationId)
    },
    orgProperties(state) {
      return state.properties.filter((p) => p.organization_id === state.activeOrganizationId)
    },
    orgPropertyIds() {
      return this.orgProperties.map((p) => p.id)
    },
    orgUnits() {
      return this.units.filter((u) => this.orgPropertyIds.includes(u.property_id))
    },
    orgUnitIds() {
      return this.orgUnits.map((u) => u.id)
    },
    orgLeases() {
      return this.leases.filter((l) => this.orgUnitIds.includes(l.unit_id))
    },
    orgLeaseIds() {
      return this.orgLeases.map((l) => l.id)
    },
    orgCharges() {
      return this.rent_charges.filter((c) => this.orgLeaseIds.includes(c.lease_id))
    },

    userById: (state) => (id) => state.users.find((u) => u.id === id),
    propertyById: (state) => (id) => state.properties.find((p) => p.id === id),
    unitById: (state) => (id) => state.units.find((u) => u.id === id),
    leaseById: (state) => (id) => state.leases.find((l) => l.id === id),

    unitActiveLease: (state) => (unitId) =>
      state.leases.find((l) => l.unit_id === unitId && l.status === 'active'),

    leaseTenants: (state) => (leaseId) => {
      const ids = state.lease_tenants.filter((lt) => lt.lease_id === leaseId)
      return ids.map((lt) => ({
        ...lt,
        user: state.users.find((u) => u.id === lt.user_id),
      }))
    },
    primaryTenant() {
      return (leaseId) => this.leaseTenants(leaseId).find((lt) => lt.is_primary) || this.leaseTenants(leaseId)[0]
    },

    propertiesWithStats() {
      return this.orgProperties.map((property) => {
        const units = this.orgUnits.filter((u) => u.property_id === property.id)
        const occupied = units.filter((u) => u.status === 'occupied')
        const unitIds = units.map((u) => u.id)
        const leases = this.orgLeases.filter((l) => unitIds.includes(l.unit_id) && l.status === 'active')
        const monthlyRent = leases.reduce((sum, l) => sum + l.monthly_rent, 0)
        return {
          ...property,
          units,
          unitCount: units.length,
          occupiedCount: occupied.length,
          vacantCount: units.filter((u) => u.status === 'vacant').length,
          occupancy: units.length ? Math.round((occupied.length / units.length) * 100) : 0,
          monthlyRent,
        }
      })
    },

    unitsDetailed() {
      return this.orgUnits.map((unit) => {
        const property = this.propertyById(unit.property_id)
        const lease = this.unitActiveLease(unit.id)
        const tenant = lease ? this.primaryTenant(lease.id)?.user : null
        const openRequests = this.maintenance_requests.filter(
          (r) => r.unit_id === unit.id && r.status !== 'completed',
        ).length
        return {
          ...unit,
          property,
          lease,
          tenant,
          openRequests,
        }
      })
    },

    leasesDetailed() {
      return this.orgLeases.map((lease) => {
        const unit = this.unitById(lease.unit_id)
        const tenant = this.primaryTenant(lease.id)?.user
        const revisionCount = this.lease_rent_revisions.filter((r) => r.lease_id === lease.id).length
        return {
          ...lease,
          unit,
          property: unit ? this.propertyById(unit.property_id) : null,
          tenant,
          revisionCount,
          outstanding: this.rent_charges.some(
            (c) => c.lease_id === lease.id && c.status !== 'paid',
          ),
        }
      })
    },

    tenantsDetailed() {
      return this.orgUsers
        .filter((u) => this.lease_tenants.some((lt) => lt.user_id === u.id))
        .map((user) => {
          const links = this.lease_tenants.filter((lt) => lt.user_id === user.id)
          const leases = links.map((lt) => this.leaseById(lt.lease_id)).filter(Boolean)
          const primaryLease = links.find((lt) => lt.is_primary)
          const lease = primaryLease ? this.leaseById(primaryLease.lease_id) : leases[0]
          const unit = lease ? this.unitById(lease.unit_id) : null
          const balance = this.orgCharges
            .filter((c) => leases.some((l) => l.id === c.lease_id) && c.status !== 'paid')
            .reduce((sum, c) => sum + c.amount_due, 0)
          return {
            ...user,
            leases,
            lease,
            unit,
            property: unit ? this.propertyById(unit.property_id) : null,
            isPrimary: Boolean(primaryLease),
            balance,
          }
        })
    },

    chargesDetailed() {
      // The API scopes charges to the token's organization; nested relations
      // come from the pinned RentChargeResource, with store joins as fallback.
      return this.rent_charges
        .map((charge) => {
          const lease = charge.lease ?? this.leaseById(charge.lease_id) ?? null
          const unit = charge.unit ?? this.unitById(lease?.unit_id) ?? null
          const property = charge.property ?? this.propertyById(unit?.property_id) ?? null
          const tenant = charge.tenant ?? (lease ? this.primaryTenant(lease.id)?.user : null)
          return { ...charge, lease, unit, property, tenant }
        })
        .sort((a, b) => b.due_date.localeCompare(a.due_date))
    },

    paymentsDetailed() {
      const chargeMap = new Map(this.orgCharges.map((c) => [c.id, c]))
      // No staff charge-list endpoint is pinned: charges may be absent, so
      // scope by the payment's pinned lease_id as well.
      const leaseIds = new Set(this.orgLeaseIds)
      return this.payments
        .filter((p) => chargeMap.has(p.rent_charge_id) || leaseIds.has(p.lease_id))
        .map((payment) => {
          const charge = chargeMap.get(payment.rent_charge_id) ?? null
          const lease = this.leaseById(charge?.lease_id ?? payment.lease_id)
          const tenant = lease ? this.primaryTenant(lease.id)?.user : null
          const unit = this.unitById(lease?.unit_id)
          return {
            ...payment,
            charge,
            lease,
            unit,
            property: this.propertyById(unit?.property_id),
            tenant,
            payer: this.userById(payment.paid_by_user_id),
          }
        })
        .sort((a, b) => (b.paid_at ?? '').localeCompare(a.paid_at ?? ''))
    },

    maintenanceDetailed() {
      return this.maintenance_requests
        .filter((r) => this.orgUnitIds.includes(r.unit_id))
        .map((request) => {
          const unit = this.unitById(request.unit_id)
          return {
            ...request,
            unit,
            property: unit ? this.propertyById(unit.property_id) : null,
            reporter: this.userById(request.created_by),
            assignee: this.userById(request.assigned_to),
            comments: this.maintenance_request_comments
              .filter((c) => c.maintenance_request_id === request.id)
              .map((c) => ({
                ...c,
                author: c.author ?? this.userById(c.author_id) ?? { name: c.author_name ?? '' },
              })),
          }
        })
        .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
    },

    proposalsDetailed() {
      return this.rent_increment_proposals
        .filter((p) => this.orgLeaseIds.includes(p.lease_id))
        .map((proposal) => {
          const lease = this.leaseById(proposal.lease_id)
          const unit = lease ? this.unitById(lease.unit_id) : null
          return {
            ...proposal,
            lease,
            unit,
            property: unit ? this.propertyById(unit.property_id) : null,
            tenant: lease ? this.primaryTenant(lease.id)?.user : null,
            increasePercent: lease?.monthly_rent
              ? Math.round(((proposal.proposed_rent - lease.monthly_rent) / lease.monthly_rent) * 1000) / 10
              : 0,
          }
        })
        .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
    },

    rolesDetailed(state) {
      return state.roles
        .filter((r) => r.organization_id === state.activeOrganizationId)
        .map((role) => ({
          ...role,
          permissionIds: state.role_has_permission
            .filter((rp) => rp.role_id === role.id)
            .map((rp) => rp.permission_id),
          memberCount: state.model_has_role.filter(
            (mr) => mr.role_id === role.id && this.orgUsers.some((u) => u.id === mr.model_id),
          ).length,
        }))
    },

    dashboardStats() {
      if (this.isLoaded('dashboard') && this.api.dashboard) {
        const summary = this.api.dashboard
        const collected = Number(summary.kpis.rent_collected_this_month) || 0
        const outstanding = Number(summary.kpis.outstanding_dues) || 0
        const billed = collected + outstanding
        const paymentsById = new Map(this.paymentsDetailed.map((item) => [item.id, item]))
        const proposalsById = new Map(this.proposalsDetailed.map((item) => [item.id, item]))
        const requestsById = new Map(this.maintenanceDetailed.map((item) => [item.id, item]))
        const recentPayments = (summary.recent_payments ?? []).map((item) =>
          paymentsById.get(item.id) ?? {
            ...item,
            tenant: null, property: null, unit: null, payer: null,
          })
        const upcomingIncrements = (summary.rent_approval_queue?.items ?? []).map((item) =>
          proposalsById.get(item.id) ?? { ...item, tenant: null, property: null, unit: null })
        const maintenancePreview = (summary.maintenance_watchlist ?? []).map((item) =>
          requestsById.get(item.id) ?? { ...item, property: null, unit: null })
        return {
          propertyCount: summary.kpis.total_properties,
          unitCount: summary.kpis.total_units,
          occupied: summary.kpis.occupied_units,
          occupancy: summary.kpis.occupancy_rate,
          billed,
          collected,
          outstanding,
          collectionRate: billed ? Math.round((collected / billed) * 100) : 0,
          openMaintenance: summary.maintenance_watchlist?.length ?? 0,
          highPriority: 0,
          pendingApprovals: summary.rent_approval_queue?.count ?? 0,
          activeLeases: summary.kpis.active_leases,
          tenantCount: this.users.filter((user) => user.role === 'tenant').length,
          months: [],
          revenue: [],
          upcomingIncrements,
          recentPayments,
          maintenancePreview,
          properties: this.propertiesWithStats,
          period: summary.period,
          currency: summary.currency,
        }
      }

      // No summary yet (still loading or blocked by 402/403): return neutral
      // values. Never fabricate revenue or billing figures.
      const properties = this.propertiesWithStats
      const units = this.orgUnits
      const occupied = units.filter((u) => u.status === 'occupied').length
      const occupancy = units.length ? Math.round((occupied / units.length) * 100) : 0
      const billed = 0
      const collected = 0
      const outstanding = 0
      const openMaintenance = []
      const highPriority = 0
      const pendingApprovals = 0
      const activeLeases = 0
      const months = []
      const revenue = []

      return {
        propertyCount: properties.length,
        unitCount: units.length,
        occupied,
        occupancy,
        billed,
        collected,
        outstanding,
        collectionRate: billed ? Math.round((collected / billed) * 100) : 0,
        openMaintenance: openMaintenance.length,
        highPriority,
        pendingApprovals,
        activeLeases,
        tenantCount: this.tenantsDetailed.length,
        months,
        revenue,
        upcomingIncrements: this.proposalsDetailed
          .filter((p) => p.status === 'pending')
          .slice(0, 4),
        recentPayments: this.paymentsDetailed.slice(0, 5),
        maintenancePreview: openMaintenance
          .slice()
          .sort((a, b) => (a.priority === 'high' ? -1 : 1) - (b.priority === 'high' ? -1 : 1))
          .slice(0, 4),
        properties,
      }
    },

    activityFeed() {
      if (this.isLoaded('dashboard') && this.api.dashboard?.activity_feed) {
        return this.api.dashboard.activity_feed.map((event, index) => {
          const key = `activity.event.${event.event_type}`
          return {
            id: `event-${index}`,
            type: 'audit',
            title: i18n.global.te(key) ? i18n.global.t(key) : event.event_type,
            meta: event.created_at ? dateOnlyLocal(event.created_at) : '',
            amount: null,
            date: event.created_at,
          }
        })
      }

      const items = [
        ...this.paymentsDetailed.slice(0, 4).map((p) => ({
          id: `pay-${p.id}`,
          type: 'payment',
          title: i18n.global.t('activity.paymentReceived', { name: p.tenant?.name || p.payer?.name }),
          meta: `${p.property?.name || ''} · ${p.unit?.unit_number || ''}`,
          amount: p.amount,
          date: p.paid_at,
        })),
        ...this.maintenanceDetailed.slice(0, 3).map((r) => ({
          id: `maint-${r.id}`,
          type: 'maintenance',
          title: r.title,
          meta: `${r.property?.name} · ${i18n.global.t('activity.unit', { number: r.unit?.unit_number })}`,
          date: r.created_at,
        })),
        ...this.proposalsDetailed.slice(0, 3).map((p) => ({
          id: `prop-${p.id}`,
          type: 'proposal',
          title: i18n.global.t('activity.rentProposal', {
            name: p.tenant?.name || i18n.global.t('activity.someTenant'),
          }),
          meta: `${p.property?.name} · ${i18n.global.t('activity.unit', { number: p.unit?.unit_number })}`,
          date: p.created_at,
        })),
      ]
      return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7)
    },
  },

  actions: {
    async _loadResource(resource, loader) {
      this.api.loading[resource] = true
      this.api.error[resource] = null
      try {
        const result = await loader()
        this.api.meta[resource] = result?.meta ?? null
        this.api.links[resource] = result?.links ?? null
        this.api.loaded[resource] = true
        return result
      } catch (error) {
        // Never log tokens; the view renders the mapped i18n error key.
        this.api.error[resource] = error
        this.api.loaded[resource] = false
        throw error
      } finally {
        this.api.loading[resource] = false
      }
    },

    async loadProperties(query = {}) {
      const result = await this._loadResource('properties', () =>
        fetchAllResources((page) => staffResources.properties.list({ ...query, page })),
      )
      this.properties = result.items.map((dto) => mapProperty(dto, this.activeOrganizationId))
      this.units = this.properties.flatMap((property) => property.units)
      return this.properties
    },

    async loadLeases(query = {}) {
      const result = await this._loadResource('leases', () =>
        fetchAllResources((page) => staffResources.leases.list({ ...query, page })),
      )
      const mapped = result.items.map((dto) => mapLease(dto, this.activeOrganizationId))
      this.leases = mapped.map((bundle) => bundle.lease)
      this.users = [...this.users, ...mapped.flatMap((bundle) => bundle.users)]
      this.lease_tenants = mapped.flatMap((bundle) => bundle.leaseTenants)
      // LeaseResource.unit is sparse ({id, unit_number, property_id}); merge
      // only those pinned fields so fully loaded unit rows stay intact.
      const sparseUnits = new Map(mapped.filter((b) => b.unit).map((b) => [b.unit.id, b.unit]))
      this.units = this.units.map((unit) => {
        const sparse = sparseUnits.get(unit.id)
        if (!sparse) return unit
        return {
          ...unit,
          id: sparse.id,
          unit_number: sparse.unit_number ?? unit.unit_number,
          property_id: sparse.property_id ?? unit.property_id,
        }
      })
      return this.leases
    },

    async loadTenants(query = {}) {
      const result = await this._loadResource('tenants', () =>
        fetchAllResources((page) =>
          staffResources.tenants.list(this.activeOrganizationId, { ...query, page }),
        ),
      )
      // Tenant users are already loaded by loadLeases; this call refreshes the
      // organization-scoped listing flags without duplicating user rows.
      // OrganizationRenter carries a separate tenant_id; use it as the user id
      // so it cannot collide with an unrelated user row.
      const incoming = result.items.map((dto) => ({
        ...mapTenant(dto, this.activeOrganizationId),
        // Document endpoints use the OrganizationRenter id, not tenant_id.
        id: dto.tenant_id ?? dto.id,
        renter_id: dto.id,
      }))
      this.users = [
        ...this.users.filter((user) => !incoming.some((tenant) => tenant.id === user.id)),
        ...incoming,
      ]
      return incoming
    },

    async loadRentCharges(query = {}) {
      // Single page: the view paginates via ?page= and the API meta/links.
      const result = await this._loadResource('rentCharges', () =>
        staffResources.rentCharges.list(query),
      )
      const items = Array.isArray(result) ? result : (result?.data ?? [])
      this.rent_charges = items.map(mapRentCharge)
      return this.rent_charges
    },

    async loadPayments(query = {}) {
      const result = await this._loadResource('payments', () =>
        fetchAllResources((page) => staffResources.payments.list({ ...query, page })),
      )
      this.payments = result.items.map(mapPayment)
      return this.payments
    },

    async loadProposals(query = {}) {
      const result = await this._loadResource('proposals', () =>
        fetchAllResources((page) => staffResources.proposals.list({ ...query, page })),
      )
      this.rent_increment_proposals = result.items.map(mapProposal)
      return this.rent_increment_proposals
    },

    async loadMaintenance(query = {}) {
      const result = await this._loadResource('maintenance', () =>
        fetchAllResources((page) => staffResources.maintenance.list({ ...query, page })),
      )
      this.maintenance_requests = result.items.map(mapMaintenanceRequest)
      return this.maintenance_requests
    },

    async loadUsers(query = {}) {
      const result = await this._loadResource('users', () =>
        fetchAllResources((page) => staffResources.users.list({ ...query, page })),
      )
      this.users = result.items.map((dto) => mapUser(dto, this.activeOrganizationId))
      return this.users
    },

    async loadRoles(query = {}) {
      const result = await this._loadResource('roles', () =>
        fetchAllResources((page) => staffResources.roles.list({ ...query, page })),
      )
      const permissionResult = await staffResources.roles.availablePermissions()
      const names = permissionList(permissionResult)
      const catalogue = names.map((name) => ({ id: name, name }))
      this.permissions = catalogue
      const mapped = result.items.map((dto) => mapRole(dto, this.activeOrganizationId, catalogue))
      this.roles = mapped.map((bundle) => bundle.role)
      this.role_has_permission = mapped.flatMap((bundle) => bundle.roleHasPermission)
      return this.roles
    },

    async markNotificationRead(id) {
      await staffResources.notifications.read(id)
      await this.loadNotifications()
    },

    async markAllNotificationsRead() {
      await staffResources.notifications.readAll()
      await this.loadNotifications()
    },

    async loadVacantUnits(query = {}) {
      const result = await this._loadResource('vacantUnits', () =>
        fetchAllResources((page) => staffResources.units.vacant({ ...query, page })),
      )
      this.vacant_units = result.items.map((dto) => ({
        ...dto,
        sqft: dto.square_feet ?? dto.sqft ?? 0,
      }))
      return this.vacant_units
    },

    async loadLeaseDocuments(leaseId) {
      const result = await this._loadResource('documents', () =>
        staffResources.documents.leaseDocuments(leaseId),
      )
      this.lease_documents = Array.isArray(result) ? result : (result?.data ?? [])
      return this.lease_documents
    },

    async loadDocumentChecklist(leaseId) {
      return staffResources.documents.leaseChecklist(leaseId)
    },

    async leaseDocumentDownload(leaseId, documentId) {
      return staffResources.documents.downloadLeaseDocument(leaseId, documentId)
    },

    async loadPropertyDocuments(propertyId) {
      const result = await this._loadResource('propertyDocuments', () =>
        staffResources.documents.propertyDocuments(propertyId),
      )
      this.property_documents = Array.isArray(result) ? result : (result?.data ?? [])
      return this.property_documents
    },

    async uploadPropertyDocument(propertyId, formData) {
      await staffResources.documents.uploadPropertyDocument(propertyId, formData)
      await this.loadPropertyDocuments(propertyId)
    },

    async propertyDocumentDownload(propertyId, documentId) {
      return staffResources.documents.downloadPropertyDocument(propertyId, documentId)
    },

    async loadTenantDocuments(renterId) {
      const result = await this._loadResource('tenantDocuments', () =>
        staffResources.documents.tenantDocuments(this.activeOrganizationId, renterId),
      )
      this.tenant_documents = Array.isArray(result) ? result : (result?.data ?? [])
      return this.tenant_documents
    },

    async uploadTenantDocument(renterId, formData) {
      await staffResources.documents.uploadTenantDocument(this.activeOrganizationId, renterId, formData)
      await this.loadTenantDocuments(renterId)
    },

    async tenantDocumentDownload(renterId, documentId) {
      return staffResources.documents.downloadTenantDocument(this.activeOrganizationId, renterId, documentId)
    },

    async terminateLease(leaseId, payload) {
      await staffResources.leases.terminate(leaseId, payload)
      await this.loadLeases()
    },

    async loadOccupants(leaseId) {
      const result = await this._loadResource('occupants', () =>
        staffResources.leases.listOccupants(leaseId),
      )
      this.occupants = Array.isArray(result) ? result : (result?.data ?? [])
      return this.occupants
    },

    async loadGuarantors(leaseId) {
      const result = await this._loadResource('guarantors', () =>
        staffResources.leases.listGuarantors(leaseId),
      )
      this.guarantors = Array.isArray(result) ? result : (result?.data ?? [])
      return this.guarantors
    },

    async createOccupant(leaseId, payload) {
      await staffResources.leases.createOccupant(leaseId, payload)
      await this.loadOccupants(leaseId)
    },

    async updateOccupant(leaseId, occupantId, payload) {
      await staffResources.leases.updateOccupant(leaseId, occupantId, payload)
      await this.loadOccupants(leaseId)
    },

    async removeOccupant(leaseId, occupantId) {
      await staffResources.leases.removeOccupant(leaseId, occupantId)
      await this.loadOccupants(leaseId)
    },

    async createGuarantor(leaseId, payload) {
      await staffResources.leases.createGuarantor(leaseId, payload)
      await this.loadGuarantors(leaseId)
    },

    async updateGuarantor(leaseId, guarantorId, payload) {
      await staffResources.leases.updateGuarantor(leaseId, guarantorId, payload)
      await this.loadGuarantors(leaseId)
    },

    async removeGuarantor(leaseId, guarantorId) {
      await staffResources.leases.removeGuarantor(leaseId, guarantorId)
      await this.loadGuarantors(leaseId)
    },

    async loadIdentityDocument(leaseId, occupantId) {
      return staffResources.identityDocuments.get(leaseId, occupantId)
    },

    // OccupantResource carries the identity-document metadata (nullable/typed
    // per the pin); the signed-URL endpoint only returns `url`.
    async loadOccupantDocument(leaseId, occupantId) {
      return staffResources.leases.occupantDocument(leaseId, occupantId)
    },

    async loadOccupantIdentity(leaseId, occupantId) {
      const occupant = await staffResources.leases.getOccupant(leaseId, occupantId)
      return mapIdentityDocument(occupant?.identity_document)
    },

    async uploadIdentityDocument(leaseId, occupantId, formData) {
      await staffResources.identityDocuments.upload(leaseId, occupantId, formData)
      await this.loadLeases()
    },

    async uploadOccupantDocument(leaseId, occupantId, formData) {
      const created = await staffResources.leases.uploadOccupantDocument(leaseId, occupantId, formData)
      const refreshed = await this.loadOccupantDocument(leaseId, occupantId).catch(() => null)
      return { ...created, ...refreshed }
    },

    async userAvatar(userId) {
      return staffResources.avatars.userAvatar(userId)
    },

    async uploadUserAvatar(userId, formData) {
      await staffResources.avatars.uploadUserAvatar(userId, formData)
    },

    async organizationLogo(organizationId) {
      return staffResources.avatars.organizationLogo(organizationId)
    },

    async uploadOrganizationLogo(organizationId, formData) {
      await staffResources.avatars.uploadOrganizationLogo(organizationId, formData)
    },

    async paymentIntent(payload) {
      return staffResources.payments.intent(payload)
    },

    async sslcommerzSession(payload) {
      return staffResources.payments.sslcommerzSession(payload)
    },

    async paymentProof(paymentId) {
      return staffResources.payments.getProof(paymentId)
    },

    async uploadPaymentProof(paymentId, formData) {
      await staffResources.payments.uploadProof(paymentId, formData)
    },

    async loadRefunds(paymentId) {
      const result = await this._loadResource('refunds', () =>
        staffResources.payments.refunds(paymentId),
      )
      this.refunds = Array.isArray(result) ? result : (result?.data ?? [])
      return this.refunds
    },

    async createRefund(paymentId, payload) {
      await staffResources.payments.createRefund(paymentId, payload)
      await this.loadRefunds(paymentId)
    },

    async refundDetail(refundId) {
      return staffResources.payments.getRefund(refundId)
    },

    async loadReport(type, query = {}) {
      const reader = {
        'monthly-income': staffResources.reports.monthlyIncome,
        'property-income': staffResources.reports.propertyIncome,
        'income-vs-expense': staffResources.reports.incomeVsExpense,
      }[type]
      if (!reader) throw new Error(`Unknown report type: ${type}`)
      this.api.loading.reports = true
      this.api.error.reports = null
      try {
        this.report = await reader(query)
        this.api.loaded.reports = true
        return this.report
      } catch (error) {
        this.api.error.reports = error
        this.api.loaded.reports = false
        throw error
      } finally {
        this.api.loading.reports = false
      }
    },

    async exportReport(query) {
      return staffResources.reports.export(query)
    },

    async createExpense(payload) {
      await staffResources.expenses.create(payload)
      await this.loadExpenses()
    },

    async updateExpense(id, payload) {
      await staffResources.expenses.update(id, payload)
      await this.loadExpenses()
    },

    async removeExpense(id) {
      await staffResources.expenses.remove(id)
      await this.loadExpenses()
    },

    async expenseReceipt(id) {
      return staffResources.expenses.getReceipt(id)
    },

    async uploadExpenseReceipt(id, formData) {
      await staffResources.expenses.uploadReceipt(id, formData)
    },

    async loadExpenses(query = {}) {
      const result = await this._loadResource('expenses', () =>
        fetchAllResources((page) => staffResources.expenses.list({ ...query, page })),
      )
      this.expenses = result.items.map((dto) => mapExpense(dto, this.activeOrganizationId))
      return this.expenses
    },

    async loadInvitations(query = {}) {
      const result = await this._loadResource('invitations', () =>
        fetchAllResources((page) => staffResources.invitations.list({ ...query, page })),
      )
      this.invitations = result.items
      return this.orgInvitations
    },

    async createInvitation(payload) {
      const result = await staffResources.invitations.create(payload)
      await this.loadInvitations()
      return result
    },

    async resendInvitation(id) {
      const result = await staffResources.invitations.resend(id)
      await this.loadInvitations()
      return result
    },

    async cancelInvitation(id) {
      await staffResources.invitations.cancel(id)
      await this.loadInvitations()
    },

    async loadNotificationPreferences(userId) {
      const result = await this._loadResource('notificationPreferences', () =>
        staffResources.preferences.get(userId),
      )
      this.notification_preferences = result ?? null
      return this.notification_preferences
    },

    async updateNotificationPreferences(userId, payload) {
      const updated = await staffResources.preferences.update(userId, payload)
      this.notification_preferences = updated ?? payload
      return this.notification_preferences
    },

    async loadNotifications(query = {}) {
      const result = await this._loadResource('notifications', () =>
        fetchAllResources((page) => staffResources.notifications.list({ ...query, page })),
      )
      this.notifications = result.items.map(mapNotification)
      return this.notifications
    },

    async loadAuditEvents(query = {}) {
      const result = await this._loadResource('auditEvents', () =>
        fetchAllResources((page) => staffResources.auditEvents.list({ ...query, page })),
      )
      this.audit_events = result.items
      return this.audit_events
    },

    async loadPaymentMethods() {
      const result = await this._loadResource('paymentMethods', () =>
        staffResources.paymentMethods.list(),
      )
      this.payment_methods = Array.isArray(result) ? result : (result?.data ?? [])
      return this.payment_methods
    },

    async loadDocumentCategories() {
      const result = await this._loadResource('documentCategories', () =>
        staffResources.documents.categories(),
      )
      this.document_categories = Array.isArray(result) ? result : (result?.data ?? [])
      return this.document_categories
    },

    async loadDashboard() {
      const result = await this._loadResource('dashboard', () =>
        staffResources.dashboard.summary(),
      )
      this.api.dashboard = mapDashboardSummary(result)
      setDisplayCurrency(this.api.dashboard.currency)
      return this.api.dashboard
    },

    hydrateSession({ organizations = [], activeOrganizationId = null } = {}) {
      this.organizations = Array.isArray(organizations) ? organizations : []
      if (activeOrganizationId !== null && activeOrganizationId !== undefined) {
        this.activeOrganizationId = activeOrganizationId
      }
    },

    async createOrganization(payload) {
      const created = await staffResources.organizations.create(payload)
      await hydrateSessionFromApi()
      return created
    },

    async updateOrganization(id, payload) {
      const updated = await staffResources.organizations.update(id, payload)
      await hydrateSessionFromApi()
      return updated
    },

    async loadPersonalAccessTokens() {
      const result = await this._loadResource('personalAccessTokens', () =>
        fetchAllResources((page) => staffResources.personalAccessTokens.list({ page })),
      )
      this.personal_access_tokens = result.items
      return this.personal_access_tokens
    },

    async createPersonalAccessToken(payload) {
      const created = await staffResources.personalAccessTokens.create(payload)
      await this.loadPersonalAccessTokens()
      return created
    },

    async revokePersonalAccessToken(id) {
      await staffResources.personalAccessTokens.remove(id)
      await this.loadPersonalAccessTokens()
    },

    async setOrganization(id) {
      await staffResources.organizations.activate(id)
      this.activeOrganizationId = id
      // Re-read every resource already used by the UI so no stale org data
      // survives the switch.
      const reload = {
        dashboard: () => this.loadDashboard(),
        properties: () => this.loadProperties(),
        leases: () => this.loadLeases(),
        tenants: () => this.loadTenants(),
        payments: () => this.loadPayments(),
        proposals: () => this.loadProposals(),
        maintenance: () => this.loadMaintenance(),
        users: () => this.loadUsers(),
        roles: () => this.loadRoles(),
        expenses: () => this.loadExpenses(),
        invitations: () => this.loadInvitations(),
        rentCharges: () => this.loadRentCharges(),
        vacantUnits: () => this.loadVacantUnits(),
        paymentMethods: () => this.loadPaymentMethods(),
        documentCategories: () => this.loadDocumentCategories(),
        notifications: () => this.loadNotifications(),
        auditEvents: () => this.loadAuditEvents(),
      }
      await Promise.all(Object.entries(reload)
        .filter(([key]) => this.api.loaded[key])
        .map(([, loader]) => loader()))
    },

    async approveProposal(id) {
      await staffResources.proposals.approve(id)
      await Promise.all([this.loadProposals(), this.loadDashboard()])
    },

    async rejectProposal(id) {
      await staffResources.proposals.reject(id)
      await Promise.all([this.loadProposals(), this.loadDashboard()])
    },

    async createProposal(payload) {
      const created = await staffResources.proposals.create(payload)
      await Promise.all([this.loadProposals(), this.loadDashboard()])
      return created
    },

    async recordPayment(chargeId, amount, method = 'bank_transfer') {
      const charge = this.rent_charges.find((item) => item.id === chargeId)
      const methods = {
        'Bank transfer': 'bank_transfer', Card: 'card', Cash: 'cash', 'bKash': 'bkash',
        Nagad: 'nagad', Check: 'check', ACH: 'ach', Other: 'other',
      }
      await staffResources.payments.create({
        lease_id: charge?.lease_id ?? null,
        rent_charge_id: chargeId,
        amount: Number(amount) || 0,
        method: methods[method] ?? method,
      })
      await Promise.all([this.loadPayments(), this.loadRentCharges(), this.loadDashboard()])
    },

    async createRentCharge(payload) {
      await staffResources.rentCharges.create(payload)
      await this.loadRentCharges()
    },

    async resendInvoice(chargeId) {
      await staffResources.rentCharges.resendInvoice(chargeId)
    },

    async updateMaintenanceStatus(id, status) {
      await staffResources.maintenance.update(id, { status })
      await this.loadMaintenance()
    },

    async addMaintenanceRequest(payload) {
      await staffResources.maintenance.create({
        ...payload,
        category: payload.category ?? 'maintenance',
      })
      await this.loadMaintenance()
    },

    async loadRentRevisions(leaseId) {
      const result = await this._loadResource('rentRevisions', () =>
        fetchAllResources((page) => staffResources.leases.rentRevisions(leaseId, { page })),
      )
      this.lease_rent_revisions = result.items
      return this.lease_rent_revisions
    },

    async loadMaintenanceComments(requestId) {
      const result = await this._loadResource('maintenanceComments', () =>
        fetchAllResources((page) => staffResources.maintenance.comments(requestId, { page })),
      )
      const items = result.items
      this.maintenance_request_comments = [
        ...this.maintenance_request_comments.filter((c) => c.maintenance_request_id !== requestId),
        ...items.map((c) => ({ ...c, maintenance_request_id: requestId })),
      ]
      return this.maintenance_request_comments.filter((c) => c.maintenance_request_id === requestId)
    },

    async addComment(requestId, body) {
      if (!body?.trim()) return
      await staffResources.maintenance.comment(requestId, { body: body.trim() })
      await this.loadMaintenanceComments(requestId)
    },

    async createProperty({ name, city, address, type, country }) {
      const propertyTypes = { apartment: 'residential', house: 'residential', commercial: 'commercial', mixed: 'mixed' }
      await staffResources.properties.create({
        name,
        type: propertyTypes[type] ?? 'residential',
        city,
        address_line_1: address ?? '',
        country: (country || 'BD').slice(0, 2).toUpperCase(),
      })
      await this.loadProperties()
    },

    async updateProperty(id, payload) {
      await staffResources.properties.update(id, payload)
      await this.loadProperties()
    },

    async deleteProperty(id) {
      await staffResources.properties.remove(id)
      await this.loadProperties()
    },

    async updateUnit(id, payload) {
      await staffResources.units.update(id, payload)
      await this.loadProperties()
    },

    async deleteUnit(id) {
      await staffResources.units.remove(id)
      await this.loadProperties()
    },

    async createUnit({ property_id, unit_number, base_rent, bedrooms, bathrooms, sqft }) {
      await staffResources.properties.createUnit(property_id, {
        unit_number,
        base_rent: Number(base_rent) || 0,
        bedrooms: Number(bedrooms) || 1,
        bathrooms: Number(bathrooms) || 1,
        square_feet: Number(sqft) || 0,
        status: 'vacant',
      })
      await this.loadProperties()
    },

    async createUser({ name, email, password, password_confirmation, role }) {
      const roleName = {
        admin: 'Admin', property_manager: 'Property manager', maintenance: 'Maintenance',
        accountant: 'Accountant', viewer: 'Viewer',
      }[role]
      const matched = this.roles.find((item) => item.name === roleName)
      await staffResources.users.create({
        name,
        email,
        password,
        password_confirmation,
        ...(matched ? { role_id: matched.id } : {}),
      })
      await this.loadUsers()
    },

    async updateUser(userId, payload) {
      await staffResources.users.update(userId, payload)
      await this.loadUsers()
    },

    async deleteUser(userId) {
      await staffResources.users.remove(userId)
      await this.loadUsers()
    },

    async assignUserRole(userId, roleId) {
      await staffResources.users.setRole(userId, { role_id: roleId })
      await this.loadUsers()
    },

    async updateUserStatus(userId, status) {
      await staffResources.users.setStatus(userId, status)
      await this.loadUsers()
    },

    async createRole(payload) {
      await staffResources.roles.create(payload)
      await this.loadRoles()
    },

    async deleteRole(roleId) {
      await staffResources.roles.remove(roleId)
      await Promise.all([this.loadRoles(), this.loadUsers()])
    },

    async toggleRolePermission(roleId, permissionId) {
      const current = new Set(this.role_has_permission
        .filter((row) => row.role_id === roleId)
        .map((row) => row.permission_id))
      if (current.has(permissionId)) current.delete(permissionId)
      else current.add(permissionId)
      if (current.size === 0) return
      const names = [...current].map((id) => this.permissions.find((p) => p.id === id)?.name ?? id)
      await staffResources.roles.update(roleId, { permissions: names })
      await this.loadRoles()
    },

  },
})
