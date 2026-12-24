import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const invitationsApi = {
  list: vi.fn(),
  create: vi.fn(),
  resend: vi.fn(),
  cancel: vi.fn(),
}

vi.mock('@zoniq/shared/api', () => ({
  staffResources: { invitations: invitationsApi },
}))

const { useAppStore } = await import('@/stores/app')

const invite = {
  id: 11,
  organization_id: 1,
  organization_renter_id: 3,
  email: 'tenant@acme.test',
  name: 'Tenant',
  phone: '01700000000',
  invitation_type: 'new_renter',
  status: 'pending',
  expires_at: '2026-12-30',
  accepted_at: null,
  created_at: '2026-12-20',
}

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  vi.clearAllMocks()
  invitationsApi.list.mockResolvedValue({ data: [invite], meta: null, links: null })
  invitationsApi.create.mockResolvedValue({ invitation: invite, invitation_token: 'tok-1' })
  invitationsApi.resend.mockResolvedValue({ invitation: invite, invitation_token: 'tok-2' })
  invitationsApi.cancel.mockResolvedValue([])
})

describe('staff invitation actions', () => {
  it('loads invitations and scopes them to the active organization', async () => {
    const store = useAppStore()
    store.activeOrganizationId = 1
    const result = await store.loadInvitations({ status: 'pending' })
    expect(invitationsApi.list).toHaveBeenCalledWith({ status: 'pending', page: 1 })
    expect(result).toEqual([invite])
    expect(store.isLoaded('invitations')).toBe(true)

    store.invitations = [{ ...invite, id: 12, organization_id: 99 }]
    expect(store.orgInvitations).toEqual([])
  })

  it('creates an invitation and reloads the list', async () => {
    const store = useAppStore()
    const payload = { name: 'Tenant', email: 'tenant@acme.test', phone: '01700000000' }
    const result = await store.createInvitation(payload)
    expect(invitationsApi.create).toHaveBeenCalledWith(payload)
    expect(result.invitation_token).toBe('tok-1')
    expect(invitationsApi.list).toHaveBeenCalledTimes(1)
  })

  it('resends and cancels invitations and reloads the list', async () => {
    const store = useAppStore()
    const result = await store.resendInvitation(11)
    expect(invitationsApi.resend).toHaveBeenCalledWith(11)
    expect(result.invitation_token).toBe('tok-2')

    await store.cancelInvitation(11)
    expect(invitationsApi.cancel).toHaveBeenCalledWith(11)
    expect(invitationsApi.list).toHaveBeenCalledTimes(2)
  })
})
