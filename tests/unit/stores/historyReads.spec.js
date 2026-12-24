import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const staffApi = {
  leases: { rentRevisions: vi.fn() },
  maintenance: { comments: vi.fn(), comment: vi.fn() },
}
const renterApi = {
  maintenance: { comments: vi.fn(), comment: vi.fn() },
}

vi.mock('@zoniq/shared/api', () => ({
  staffResources: staffApi,
  renterResources: renterApi,
}))

const { useAppStore } = await import('@/stores/app')
const { useRenterStore } = await import('@renter/stores/app')

const revisions = [{ id: 1, lease_id: 7, old_rent: '20000.00', new_rent: '25000.00', effective_from: '2026-01-01' }]
const comments = [{ id: 2, body: 'Fixed', author_id: 3, author_name: 'Alex', created_at: '2026-01-02' }]

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  staffApi.leases.rentRevisions.mockResolvedValue(revisions)
  staffApi.maintenance.comments.mockResolvedValue(comments)
  staffApi.maintenance.comment.mockResolvedValue({})
  renterApi.maintenance.comments.mockResolvedValue(comments)
  renterApi.maintenance.comment.mockResolvedValue({})
})

describe('staff history reads', () => {
  it('loads rent revisions for a lease', async () => {
    const store = useAppStore()
    expect(await store.loadRentRevisions(7)).toEqual(revisions)
    expect(staffApi.leases.rentRevisions).toHaveBeenCalledWith(7, { page: 1 })
    expect(store.isLoaded('rentRevisions')).toBe(true)
  })

  it('loads maintenance comments and reloads them after posting', async () => {
    const store = useAppStore()
    expect(await store.loadMaintenanceComments(4)).toEqual([
      { ...comments[0], maintenance_request_id: 4 },
    ])
    expect(staffApi.maintenance.comments).toHaveBeenCalledWith(4, { page: 1 })

    await store.addComment(4, 'Done')
    expect(staffApi.maintenance.comment).toHaveBeenCalledWith(4, { body: 'Done' })
    expect(staffApi.maintenance.comments).toHaveBeenCalledTimes(2)
  })
})

describe('renter history reads', () => {
  it('loads and reloads maintenance comments', async () => {
    const store = useRenterStore()
    expect(await store.loadMaintenanceComments(4)).toEqual(comments)
    await store.addMaintenanceComment(4, 'Thanks')
    expect(renterApi.maintenance.comment).toHaveBeenCalledWith(4, { body: 'Thanks' })
    expect(renterApi.maintenance.comments).toHaveBeenCalledTimes(2)
  })

  it('follows pagination across every page', async () => {
    const store = useRenterStore()
    renterApi.maintenance.comments
      .mockResolvedValueOnce({ data: [comments[0]], meta: { last_page: 2 } })
      .mockResolvedValueOnce({ data: [{ ...comments[0], id: 9 }], meta: { last_page: 2 } })
    expect(await store.loadMaintenanceComments(4)).toHaveLength(2)
    expect(renterApi.maintenance.comments).toHaveBeenNthCalledWith(2, 4, { page: 2 })
  })
})
