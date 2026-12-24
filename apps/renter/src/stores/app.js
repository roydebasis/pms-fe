import { defineStore } from 'pinia'
import { renterResources } from '@zoniq/shared/api'

const empty = () => ({
  loaded: {}, loading: {}, error: {}, meta: {},
  dashboard: null, leases: [], ledger: [], payments: [], paymentMethods: [],
  notifications: [], maintenance: [], maintenanceComments: {}, documents: [], invitations: [], auditEvents: [],
  notificationPreferences: null,
  leaseDocuments: [],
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
    async loadNotificationPreferences() {
      const data = await this.load('notificationPreferences', () => renterResources.preferences.get())
      this.notificationPreferences = data ?? null
      return this.notificationPreferences
    },
    async updateNotificationPreferences(payload) {
      const updated = await renterResources.preferences.update(payload)
      this.notificationPreferences = updated ?? payload
      return this.notificationPreferences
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
    async loadMaintenanceComments(id) {
      const items = []
      let page = 1
      let lastPage = 1
      await this.load('maintenanceComments', async () => {
        do {
          const result = await renterResources.maintenance.comments(id, { page })
          items.push(...(Array.isArray(result) ? result : (result?.data ?? [])))
          lastPage = result?.meta?.last_page ?? 1
          page += 1
        } while (page <= lastPage)
        return items
      })
      this.maintenanceComments = { ...this.maintenanceComments, [id]: items }
      return items
    },
    async addMaintenanceComment(id, body) {
      await renterResources.maintenance.comment(id, { body })
      await this.loadMaintenanceComments(id)
    },
    async startCheckout(payload) {
      return renterResources.payments.sslcommerzSession(payload)
    },
    async uploadPaymentProof(paymentId, formData) {
      await renterResources.payments.uploadProof(paymentId, formData)
    },
    async paymentProof(paymentId) {
      return renterResources.payments.getProof(paymentId)
    },
    async loadDocuments() {
      const data = await this.load('documents', () => renterResources.documents.tenantDocuments())
      this.documents = Array.isArray(data) ? data : (data?.data ?? [])
      return this.documents
    },
    async loadLeaseDocuments(leaseId) {
      const data = await this.load('leaseDocuments', () => renterResources.leases.documents(leaseId))
      this.leaseDocuments = Array.isArray(data) ? data : (data?.data ?? [])
      return this.leaseDocuments
    },
    async downloadLeaseDocument(documentId) {
      return renterResources.documents.download(documentId)
    },
    async downloadTenantDocument(documentId) {
      return renterResources.documents.scopedDownload(documentId)
    },
    async loadAvatar() {
      return this.load('avatar', () => renterResources.avatars.avatar())
    },
    async uploadAvatar(formData) {
      await renterResources.avatars.uploadAvatar(formData)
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
