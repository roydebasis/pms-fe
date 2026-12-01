import { defineStore } from 'pinia'
import { platformResources } from '@zoniq/shared/api'

export const usePlatformStore = defineStore('platform', {
  state: () => ({
    loaded: {}, loading: {}, error: {}, meta: {},
    me: null, organizations: [], plans: [], grants: [],
  }),
  getters: {
    isLoaded: (state) => (key) => Boolean(state.loaded[key]),
    isLoading: (state) => (key) => Boolean(state.loading[key]),
    apiError: (state) => (key) => state.error[key] ?? null,
    apiMeta: (state) => (key) => state.meta[key] ?? null,
  },
  actions: {
    async load(key, reader) {
      this.loading[key] = true
      this.error[key] = null
      try {
        const data = await reader()
        this.meta[key] = data?.meta ?? null
        this.loaded[key] = true
        return data
      } catch (error) {
        this.error[key] = error
        this.loaded[key] = false
        throw error
      } finally {
        this.loading[key] = false
      }
    },
    async loadMe() {
      this.me = await this.load('me', () => platformResources.platform.me())
      return this.me
    },
    async loadOrganizations() {
      const data = await this.load('organizations', () => platformResources.organizations.list())
      this.organizations = Array.isArray(data) ? data : (data?.data ?? [])
      return this.organizations
    },
    async loadPlans() {
      const data = await this.load('plans', () => platformResources.platform.listPlans())
      this.plans = Array.isArray(data) ? data : (data?.data ?? [])
      return this.plans
    },
    async createPlan(payload) {
      await platformResources.platform.createPlan(payload)
      await this.loadPlans()
    },
    async loadGrants() {
      const data = await this.load('grants', () => platformResources.platform.listSupportGrants())
      this.grants = Array.isArray(data) ? data : (data?.data ?? [])
      return this.grants
    },
    async revokeGrant(id) {
      await platformResources.platform.revokeSupportGrant(id)
      await this.loadGrants()
    },
  },
})
