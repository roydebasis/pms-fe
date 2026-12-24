import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const hydrateSessionFromApi = vi.fn().mockResolvedValue({})
const staffApi = {
  leases: { occupantDocument: vi.fn(), uploadOccupantDocument: vi.fn() },
  preferences: { get: vi.fn(), update: vi.fn() },
  proposals: { create: vi.fn(), list: vi.fn(), approve: vi.fn(), reject: vi.fn() },
  dashboard: { summary: vi.fn() },
}
const renterApi = {
  preferences: { get: vi.fn(), update: vi.fn() },
}

vi.mock('@/composables/useAuth', () => ({ hydrateSessionFromApi }))
vi.mock('@zoniq/shared/api', () => ({
  staffResources: staffApi,
  renterResources: renterApi,
}))

const { useAppStore } = await import('@/stores/app')
const { useRenterStore } = await import('@renter/stores/app')

const prefs = {
  channels: { email: true, sms: false, push: true },
  categories: { rent_due: true, maintenance_updates: false, announcements: true },
}
const doc = { occupant_id: 4, document_type: 'passport', document_number: 'X1', document_url: 'https://signed.test/doc' }

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  staffApi.leases.occupantDocument.mockResolvedValue(doc)
  staffApi.leases.uploadOccupantDocument.mockResolvedValue({ id: 4, url: 'https://signed.test/fresh' })
  staffApi.preferences.get.mockResolvedValue(prefs)
  staffApi.preferences.update.mockResolvedValue(prefs)
  staffApi.proposals.create.mockResolvedValue({ id: 9 })
  staffApi.proposals.list.mockResolvedValue([])
  staffApi.dashboard.summary.mockResolvedValue({})
  renterApi.preferences.get.mockResolvedValue(prefs)
  renterApi.preferences.update.mockResolvedValue(prefs)
})

describe('staff contract-gap actions', () => {
  it('uploads an occupant document and refreshes its metadata/signed url', async () => {
    const store = useAppStore()
    const formData = new FormData()
    const result = await store.uploadOccupantDocument(7, 4, formData)
    expect(staffApi.leases.uploadOccupantDocument).toHaveBeenCalledWith(7, 4, formData)
    expect(staffApi.leases.occupantDocument).toHaveBeenCalledWith(7, 4)
    expect(result.document_url).toBe('https://signed.test/doc')
    expect(result.url).toBe('https://signed.test/fresh')
  })

  it('loads and updates staff notification preferences', async () => {
    const store = useAppStore()
    expect(await store.loadNotificationPreferences(3)).toEqual(prefs)
    expect(staffApi.preferences.get).toHaveBeenCalledWith(3)
    expect(store.isLoaded('notificationPreferences')).toBe(true)

    await store.updateNotificationPreferences(3, prefs)
    expect(staffApi.preferences.update).toHaveBeenCalledWith(3, prefs)
    expect(store.notification_preferences).toEqual(prefs)
  })

  it('creates a manual rent proposal and reloads proposals and dashboard', async () => {
    const store = useAppStore()
    const payload = { lease_id: 7, proposed_rent: 28000, note: 'Market rate' }
    const result = await store.createProposal(payload)
    expect(staffApi.proposals.create).toHaveBeenCalledWith(payload)
    expect(result.id).toBe(9)
    expect(staffApi.proposals.list).toHaveBeenCalled()
    expect(staffApi.dashboard.summary).toHaveBeenCalled()
  })
})

describe('renter notification preferences', () => {
  it('loads and updates preferences', async () => {
    const store = useRenterStore()
    expect(await store.loadNotificationPreferences()).toEqual(prefs)
    expect(renterApi.preferences.get).toHaveBeenCalledOnce()
    expect(store.isLoaded('notificationPreferences')).toBe(true)

    await store.updateNotificationPreferences(prefs)
    expect(renterApi.preferences.update).toHaveBeenCalledWith(prefs)
    expect(store.notificationPreferences).toEqual(prefs)
  })
})
