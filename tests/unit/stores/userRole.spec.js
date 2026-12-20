import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const users = { list: vi.fn(), setRole: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { users } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  users.list.mockResolvedValue({ data: [], meta: {}, links: {} })
  users.setRole.mockResolvedValue({ id: 3, roles: [{ name: 'viewer' }] })
})

describe('user role assignment', () => {
  it('posts the pinned role_id and reloads users', async () => {
    const store = useAppStore()
    await store.assignUserRole(3, 7)

    expect(users.setRole).toHaveBeenCalledWith(3, { role_id: 7 })
    expect(users.list).toHaveBeenCalled()
  })
})
