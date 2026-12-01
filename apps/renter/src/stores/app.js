import { defineStore } from 'pinia'
import { renterResources } from '@zoniq/shared/api'

const empty = () => ({
  loaded: {}, loading: {}, error: {}, meta: {},
  dashboard: null, leases: [], ledger: [], payments: [], paymentMethods: [],
  notifications: [], maintenance: [], documents: [], invitations: [], auditEvents: [],
})

export const useRenterStore = defineStore('renter', {
  state: empty,
  getters: {
    isLoaded: (state) => (key) => Boolean(state.loaded[key]),
    isLoading: (state) => (key) => Boolean(state.loading[key]),
    apiError: (state) => (key) => state.error[key] ?? null,
    apiMeta: (state) => (key) => state.meta[key] ?? null,
  },
  actions: {
    async load(resource, reader) {
      this.loading[resource] = true
      this.error[resource] = null
      try {
        const result = await reader()
        this.meta[resource] = result?.meta ?? null
        this.loaded[resource] = true
        return result
      } catch (error) {
        this.error[resource] = error
        this.loaded[resource] = false
        throw error
      } finally {
        this.loading[resource] = false
      }
    },

    async loadDashboard() {
      this.dashboard = await this.load('dashboard', () => renterResources.dashboard())
      return this.dashboard
    },
    async loadLeases() {
      const data = await this.load('leases', () => renterResources.leases.list())
      this.leases = Array.isArray(data) ? data : (data?.data ?? [])
      return this.leases
    },
    async loadLedger(leaseId) {
      this.ledger = await this.load('ledger', () => renterResources.leases.ledger(leaseId))
      return this.ledger
    },
    async loadPayments() {
      const data = await this.load('payments', () => renterResources.payments.list())
      this.payments = Array.isArray(data) ? data : (data?.data ?? [])
      return this.payments
    },
    async loadPaymentMethods() {
      const data = await this.load('paymentMethods', () => renterResources.paymentMethods.list())
      this.paymentMethods = Array.isArray(data) ? data : (data?.data ?? [])
      return this.paymentMethods
    },
    async loadNotifications() {
      const data = await this.load('notifications', () => renterResources.notifications.list())
      this.notifications = Array.isArray(data) ? data : (data?.data ?? [])
      return this.notifications
    },
    async markAllNotificationsRead() {
      await renterResources.notifications.readAll()
      await this.loadNotifications()
    },
    async loadMaintenance() {
      const data = await this.load('maintenance', () => renterResources.maintenance.list())
      this.maintenance = Array.isArray(data) ? data : (data?.data ?? [])
      return this.maintenance
    },
    async addMaintenance(payload) {
      await renterResources.maintenance.create(payload)
      await this.loadMaintenance()
    },
    async loadDocuments() {
      const data = await this.load('documents', () => renterResources.documents.tenantDocuments())
      this.documents = Array.isArray(data) ? data : (data?.data ?? [])
      return this.documents
    },
    async loadInvitations() {
      const data = await this.load('invitations', () => renterResources.invitations.list())
      this.invitations = Array.isArray(data) ? data : (data?.data ?? [])
      return this.invitations
    },
    async acceptInvitation(id, token) {
      await renterResources.invitations.accept(id, { token, consent: true })
      await this.loadInvitations()
    },
    async declineInvitation(id) {
      await renterResources.invitations.decline(id)
      await this.loadInvitations()
    },
    async loadAuditEvents() {
      const data = await this.load('auditEvents', () => renterResources.auditEvents.list())
      this.auditEvents = Array.isArray(data) ? data : (data?.data ?? [])
      return this.auditEvents
    },
  },
})
