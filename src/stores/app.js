import { defineStore } from 'pinia'
import { i18n } from '@/i18n'
import { createSeedState } from '@/data/seed'
import { staffResources } from '@/api'
import { setDisplayCurrency, todayISO, dateLocale } from '@/utils/format'
import {
  mapCharge,
  mapDashboardSummary,
  mapExpense,
  mapLease,
  mapMaintenanceRequest,
  mapNotification,
  mapPayment,
  permissionList,
  mapProposal,
  mapProperty,
  mapRole,
  mapTenant,
  mapUnit,
  mapUser,
} from './mappers'

const STORAGE_KEY = 'zoniq-ui-state-v1'
const dateOnlyLocal = (value) => (typeof value === 'string' ? value.slice(0, 10) : '')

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

function loadState() {
  const fallback = createSeedState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return fallback
    const valid = Object.keys(fallback).every((key) =>
      Array.isArray(fallback[key]) ? Array.isArray(parsed[key]) : parsed[key] !== undefined,
    )
    if (!valid) return fallback
    if (!parsed.organizations.some((org) => org.id === parsed.activeOrganizationId)) return fallback
    return { ...fallback, ...parsed }
  } catch (err) {
    console.warn('Could not restore saved Zoniq state:', err)
    return fallback
  }
}

const nextId = (items) => (items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1)

export const useAppStore = defineStore('app', {
  state: () => ({ ...loadState(), api: createApiState() }),

  getters: {
    isLoaded: (state) => (resource) => Boolean(state.api.loaded[resource]),
    isLoading: (state) => (resource) => Boolean(state.api.loading[resource]),
    apiError: (state) => (resource) => state.api.error[resource] ?? null,
    apiMeta: (state) => (resource) => state.api.meta[resource] ?? null,
    apiLinks: (state) => (resource) => state.api.links[resource] ?? null,
    currentOrganization(state) {
      return state.organizations.find((o) => o.id === state.activeOrganizationId) || state.organizations[0]
    },
    organizationsList(state) {
      return state.organizations
    },
    orgUsers(state) {
      return state.users.filter((u) => u.organization_id === state.activeOrganizationId)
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
      return this.orgCharges
        .map((charge) => {
          const lease = this.leaseById(charge.lease_id)
          const unit = lease ? this.unitById(lease.unit_id) : null
          const tenant = lease ? this.primaryTenant(lease.id)?.user : null
          const payment = this.payments.find((p) => p.rent_charge_id === charge.id)
          return {
            ...charge,
            lease,
            unit,
            property: unit ? this.propertyById(unit.property_id) : null,
            tenant,
            payment,
          }
        })
        .sort((a, b) => b.due_date.localeCompare(a.due_date))
    },

    paymentsDetailed() {
      const chargeMap = new Map(this.orgCharges.map((c) => [c.id, c]))
      return this.payments
        .filter((p) => chargeMap.has(p.rent_charge_id))
        .map((payment) => {
          const charge = chargeMap.get(payment.rent_charge_id)
          const lease = this.leaseById(charge.lease_id)
          const tenant = lease ? this.primaryTenant(lease.id)?.user : null
          return {
            ...payment,
            charge,
            lease,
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
              .map((c) => ({ ...c, author: this.userById(c.author_id) })),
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

      const properties = this.propertiesWithStats
      const units = this.orgUnits
      const occupied = units.filter((u) => u.status === 'occupied').length
      const occupancy = units.length ? Math.round((occupied / units.length) * 100) : 0

      const currentPeriod = '2026-11-01'
      const currentCharges = this.orgCharges.filter((c) => c.due_date === currentPeriod)
      const billed = currentCharges.reduce((sum, c) => sum + c.amount_due, 0)
      const collected = currentCharges
        .filter((c) => c.status === 'paid')
        .reduce((sum, c) => sum + c.amount_due, 0)
      const outstanding = currentCharges
        .filter((c) => c.status !== 'paid')
        .reduce((sum, c) => sum + c.amount_due, 0)

      const openMaintenance = this.maintenanceDetailed.filter((r) => r.status !== 'completed')
      const highPriority = openMaintenance.filter((r) => r.priority === 'high').length
      const pendingApprovals = this.proposalsDetailed.filter((p) => p.status === 'pending').length
      const activeLeases = this.orgLeases.filter((l) => l.status === 'active').length

      const monthFormatter = new Intl.DateTimeFormat(dateLocale(), { month: 'short', timeZone: 'UTC' })
      const months = Array.from({ length: 6 }, (_, index) =>
        monthFormatter.format(new Date(Date.UTC(2026, 5 + index, 1))),
      )
      const revenue = [68400, 71200, 70500, 73800, 76100, collected + 2200]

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
        id: dto.tenant_id ?? dto.id,
      }))
      this.users = [
        ...this.users.filter((user) => !incoming.some((tenant) => tenant.id === user.id)),
        ...incoming,
      ]
      return incoming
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

    async loadIdentityDocument(leaseId, occupantId) {
      return staffResources.identityDocuments.get(leaseId, occupantId)
    },

    async uploadIdentityDocument(leaseId, occupantId, formData) {
      await staffResources.identityDocuments.upload(leaseId, occupantId, formData)
      await this.loadLeases()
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

    async loadExpenses(query = {}) {
      const result = await this._loadResource('expenses', () =>
        fetchAllResources((page) => staffResources.expenses.list({ ...query, page })),
      )
      this.expenses = result.items.map((dto) => mapExpense(dto, this.activeOrganizationId))
      return this.expenses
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
      await Promise.all([this.loadPayments(), this.loadDashboard()])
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

    async addComment(requestId, body) {
      if (!body?.trim()) return
      await staffResources.maintenance.comment(requestId, { body: body.trim() })
      await this.loadMaintenance()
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

    createWorkspace(name) {
      const organization = {
        id: nextId(this.organizations),
        name: name.trim(),
        subscription_status: 'trialing',
        plan: 'Starter',
        created_at: todayISO(),
      }
      this.organizations.push(organization)

      // Give the new workspace the same system roles and permissions as the
      // first seeded organization so role management works immediately.
      const templates = [
        ['Admin', 'Full access to the organization'],
        ['Property manager', 'Manages properties, units and leases'],
        ['Maintenance', 'Handles maintenance requests'],
        ['Accountant', 'Handles rent charges and payments'],
        ['Viewer', 'Read-only access'],
      ]
      let adminRoleId = null
      templates.forEach(([roleName, description]) => {
        const roleId = nextId(this.roles)
        this.roles.push({ id: roleId, organization_id: organization.id, name: roleName, is_system: true, description })
        if (roleName === 'Admin') adminRoleId = roleId
        const source = this.roles.find((r) => r.organization_id === 1 && r.name === roleName)
        if (source) {
          this.role_has_permission
            .filter((rp) => rp.role_id === source.id)
            .forEach((rp) => this.role_has_permission.push({ role_id: roleId, permission_id: rp.permission_id }))
        }
      })

      // The current user becomes the owner/admin of the new workspace. The
      // ERD models a USER as belonging to one organization, so we add a
      // membership row for them in the new organization.
      const creator = this.userById(1)
      if (creator) {
        const memberId = nextId(this.users)
        this.users.push({
          ...creator,
          id: memberId,
          organization_id: organization.id,
          role: 'admin',
        })
        if (adminRoleId) this.model_has_role.push({ role_id: adminRoleId, model_id: memberId })
      }

      this.activeOrganizationId = organization.id
      return organization
    },

    createToken(name) {
      this.personal_access_tokens.push({
        id: nextId(this.personal_access_tokens),
        tokenable_id: 1,
        name,
        token: `zq_live_•••••••••••••${Math.random().toString(16).slice(2, 6)}`,
        created_at: todayISO(),
        last_used_at: null,
      })
    },

    revokeToken(id) {
      this.personal_access_tokens = this.personal_access_tokens.filter((t) => t.id !== id)
    },

    resetDemoData() {
      this.$state = createSeedState()
    },
  },
})
