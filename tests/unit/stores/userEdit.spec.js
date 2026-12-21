import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const users = { list: vi.fn(), update: vi.fn(), remove: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { users } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  users.list.mockResolvedValue({ data: [], meta: {}, links: {} })
  users.update.mockResolvedValue({})
  users.remove.mockResolvedValue({})
})

describe('user edit and delete', () => {
  it('updates the pinned fields without organization_id and reloads', async () => {
    const store = useAppStore()
    await store.updateUser(3, { name: 'Alex', email: 'a@example.com', phone: null })

    expect(users.update).toHaveBeenCalledWith(3, expect.not.objectContaining({ organization_id: expect.anything() }))
    expect(users.update).toHaveBeenCalledWith(3, { name: 'Alex', email: 'a@example.com', phone: null })
    expect(users.list).toHaveBeenCalled()
  })

  it('deletes the user and reloads', async () => {
    const store = useAppStore()
    await store.deleteUser(3)

    expect(users.remove).toHaveBeenCalledWith(3)
    expect(users.list).toHaveBeenCalled()
  })
})
