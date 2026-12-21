import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const roles = { list: vi.fn(), remove: vi.fn(), availablePermissions: vi.fn() }
const users = { list: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { roles, users } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  roles.list.mockResolvedValue({ data: [], meta: {}, links: {} })
  roles.remove.mockResolvedValue({})
  roles.availablePermissions.mockResolvedValue([])
  users.list.mockResolvedValue({ data: [], meta: {}, links: {} })
})

describe('role deletion', () => {
  it('deletes via the pinned path and reloads roles and users', async () => {
    const store = useAppStore()
    await store.deleteRole(4)

    expect(roles.remove).toHaveBeenCalledWith(4)
    expect(roles.list).toHaveBeenCalled()
    expect(users.list).toHaveBeenCalled()
  })
})
