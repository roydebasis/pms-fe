import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const renterResources = {
  dashboard: vi.fn(),
  leases: { list: vi.fn(), ledger: vi.fn(), documents: vi.fn() },
  payments: {
    list: vi.fn(),
    sslcommerzSession: vi.fn(),
    uploadProof: vi.fn(),
    getProof: vi.fn(),
  },
  paymentMethods: { list: vi.fn() },
  notifications: { list: vi.fn(), readAll: vi.fn() },
  maintenance: { list: vi.fn(), create: vi.fn(), comment: vi.fn(), comments: vi.fn() },
  documents: { tenantDocuments: vi.fn(), download: vi.fn(), scopedDownload: vi.fn() },
  invitations: { list: vi.fn(), accept: vi.fn(), decline: vi.fn() },
  avatars: { avatar: vi.fn(), uploadAvatar: vi.fn() },
  auditEvents: { list: vi.fn() },
}

const platformResources = {
  organizations: { list: vi.fn(), get: vi.fn() },
  avatars: { avatar: vi.fn(), uploadAvatar: vi.fn() },
  platform: {
    me: vi.fn(),
    listPlans: vi.fn(),
    createPlan: vi.fn(),
    updatePlan: vi.fn(),
    removePlan: vi.fn(),
    listSupportGrants: vi.fn(),
    createSupportGrant: vi.fn(),
    revokeSupportGrant: vi.fn(),
  },
}

vi.mock('@zoniq/shared/api', () => ({ renterResources, platformResources }))

const { useRenterStore } = await import('@renter/stores/app')
const { usePlatformStore } = await import('@platform/stores/app')

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('renter store portal actions', () => {
  it('creates checkout sessions and uploads proofs through pinned methods', async () => {
    const store = useRenterStore()
    renterResources.payments.sslcommerzSession.mockResolvedValue({ redirect_url: 'https://gw' })
    renterResources.payments.uploadProof.mockResolvedValue({})
    renterResources.payments.getProof.mockResolvedValue({ url: 'https://proof' })

    await expect(store.startCheckout({ lease_id: 1, amount: '100', method: 'sslcommerz' })).resolves.toEqual({ redirect_url: 'https://gw' })
    await store.uploadPaymentProof(9, new FormData())
    await expect(store.paymentProof(9)).resolves.toEqual({ url: 'https://proof' })

    expect(renterResources.payments.sslcommerzSession).toHaveBeenCalledWith({ lease_id: 1, amount: '100', method: 'sslcommerz' })
    expect(renterResources.payments.uploadProof).toHaveBeenCalledWith(9, expect.any(FormData))
    expect(renterResources.payments.getProof).toHaveBeenCalledWith(9)
  })

  it('posts maintenance comments and downloads scoped documents', async () => {
    const store = useRenterStore()
    renterResources.maintenance.comment.mockResolvedValue({})
    renterResources.maintenance.comments.mockResolvedValue([])
    renterResources.documents.scopedDownload.mockResolvedValue({ url: 'https://doc' })
    renterResources.documents.download.mockResolvedValue({ url: 'https://lease-doc' })

    await store.addMaintenanceComment(3, 'Still leaking')
    expect(renterResources.maintenance.comment).toHaveBeenCalledWith(3, { body: 'Still leaking' })

    await expect(store.downloadTenantDocument(4)).resolves.toEqual({ url: 'https://doc' })
    await expect(store.downloadLeaseDocument(5)).resolves.toEqual({ url: 'https://lease-doc' })
  })

  it('loads lease documents and audit events with pagination metadata', async () => {
    const store = useRenterStore()
    renterResources.leases.documents.mockResolvedValue({ data: [{ id: 1 }], meta: { current_page: 1 } })
    renterResources.auditEvents.list.mockResolvedValue({ data: [{ id: 2 }], meta: { current_page: 2 } })

    await store.loadLeaseDocuments(7)
    await store.loadAuditEvents()

    expect(store.leaseDocuments).toEqual([{ id: 1 }])
    expect(store.apiMeta('auditEvents')).toEqual({ current_page: 2 })
  })
})

describe('platform store portal actions', () => {
  it('updates and deletes plans, then reloads the list', async () => {
    const store = usePlatformStore()
    platformResources.platform.listPlans.mockResolvedValue({ data: [{ id: 1, name: 'Starter' }] })
    platformResources.platform.updatePlan.mockResolvedValue({})
    platformResources.platform.removePlan.mockResolvedValue({})

    await store.updatePlan(1, { name: 'Starter' })
    await store.removePlan(1)

    expect(platformResources.platform.updatePlan).toHaveBeenCalledWith(1, { name: 'Starter' })
    expect(platformResources.platform.removePlan).toHaveBeenCalledWith(1)
    expect(platformResources.platform.listPlans).toHaveBeenCalledTimes(2)
  })

  it('loads a single organization and creates support grants', async () => {
    const store = usePlatformStore()
    platformResources.organizations.get.mockResolvedValue({ id: 3, name: 'Acme' })
    platformResources.platform.listSupportGrants.mockResolvedValue({ data: [{ id: 1 }] })
    platformResources.platform.createSupportGrant.mockResolvedValue({})

    await store.loadOrganization(3)
    expect(store.organization).toEqual({ id: 3, name: 'Acme' })

    await store.createGrant({ organization_id: 3, reason: 'Help', expires_at: '2026-12-31T10:00', platform_admin_id: 1 })
    expect(store.grants).toEqual([{ id: 1 }])
  })

  it('loads the platform avatar through the /me/avatar path resource', async () => {
    const store = usePlatformStore()
    platformResources.avatars.avatar.mockResolvedValue({ path_set: true, url: 'https://avatar' })

    await expect(store.loadAvatar()).resolves.toEqual({ path_set: true, url: 'https://avatar' })
    expect(platformResources.avatars.avatar).toHaveBeenCalled()
  })
})
