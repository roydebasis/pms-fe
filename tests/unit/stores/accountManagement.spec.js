import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const hydrateSessionFromApi = vi.fn().mockResolvedValue({})
const api = {
  users: { list: vi.fn(), setStatus: vi.fn() },
  organizations: { create: vi.fn(), update: vi.fn() },
  personalAccessTokens: { list: vi.fn(), create: vi.fn(), remove: vi.fn() },
}

vi.mock('@/composables/useAuth', () => ({ hydrateSessionFromApi }))
vi.mock('@zoniq/shared/api', () => ({ staffResources: api }))

const { useAppStore } = await import('@/stores/app')
const { mapUser } = await import('@zoniq/shared/stores/mappers')

const user = { id: 3, name: 'Alex', email: 'alex@acme.test', phone: null, status: 'suspended', email_verified_at: null, organizations: [], roles: [] }
const token = { id: 5, name: 'CI', abilities: ['*'], active_organization_id: 1, last_used_at: null, expires_at: null, created_at: '2026-12-20' }

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  hydrateSessionFromApi.mockResolvedValue({})
  api.users.list.mockResolvedValue([user])
  api.users.setStatus.mockResolvedValue(user)
  api.organizations.create.mockResolvedValue({ id: 2, name: 'New Org' })
  api.organizations.update.mockResolvedValue({ id: 1, name: 'Renamed' })
  api.personalAccessTokens.list.mockResolvedValue([token])
  api.personalAccessTokens.create.mockResolvedValue({ ...token, token: 'secret-raw-token' })
  api.personalAccessTokens.remove.mockResolvedValue([])
})

describe('account management store actions', () => {
  it('maps the pinned user status instead of forcing active', () => {
    expect(mapUser(user, 1).status).toBe('suspended')
  })

  it('updates user status and reloads users', async () => {
    const store = useAppStore()
    await store.updateUserStatus(3, 'suspended')
    expect(api.users.setStatus).toHaveBeenCalledWith(3, 'suspended')
    expect(api.users.list).toHaveBeenCalled()
    expect(store.users[0].status).toBe('suspended')
  })

  it('creates and updates organizations and re-hydrates the session', async () => {
    const store = useAppStore()
    await store.createOrganization({ name: 'New Org' })
    expect(api.organizations.create).toHaveBeenCalledWith({ name: 'New Org' })
    expect(hydrateSessionFromApi).toHaveBeenCalledTimes(1)

    await store.updateOrganization(1, { name: 'Renamed' })
    expect(api.organizations.update).toHaveBeenCalledWith(1, { name: 'Renamed' })
    expect(hydrateSessionFromApi).toHaveBeenCalledTimes(2)
  })

  it('lists, creates and revokes personal access tokens', async () => {
    const store = useAppStore()
    expect(await store.loadPersonalAccessTokens()).toEqual([token])
    expect(store.isLoaded('personalAccessTokens')).toBe(true)

    const created = await store.createPersonalAccessToken({ name: 'CI' })
    expect(api.personalAccessTokens.create).toHaveBeenCalledWith({ name: 'CI' })
    expect(created.token).toBe('secret-raw-token')

    await store.revokePersonalAccessToken(5)
    expect(api.personalAccessTokens.remove).toHaveBeenCalledWith(5)
    expect(api.personalAccessTokens.list).toHaveBeenCalledTimes(3)
  })
})
