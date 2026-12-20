import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const leases = { terminate: vi.fn(), list: vi.fn() }

vi.mock('@zoniq/shared/api', () => ({ staffResources: { leases } }))

const { useAppStore } = await import('@/stores/app')

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  leases.terminate.mockResolvedValue({})
  leases.list.mockResolvedValue({ data: [], meta: {}, links: {} })
})

describe('lease termination', () => {
  it('posts the pinned end_date body and reloads leases', async () => {
    const store = useAppStore()
    await store.terminateLease(7, { end_date: '2026-12-31T00:00:00Z' })

    expect(leases.terminate).toHaveBeenCalledWith(7, { end_date: '2026-12-31T00:00:00Z' })
    expect(leases.list).toHaveBeenCalled()
  })

  it('accepts a null end_date', async () => {
    const store = useAppStore()
    await store.terminateLease(7, { end_date: null })
    expect(leases.terminate).toHaveBeenCalledWith(7, { end_date: null })
  })
})
