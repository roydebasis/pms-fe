import { describe, expect, it, vi } from 'vitest'
import { needsFreshLink, openFreshSignedUrl, openSignedUrl } from '@zoniq/shared/api/signedUrl'

describe('signed link refresh', () => {
  it('detects expired or revoked signed links', () => {
    expect(needsFreshLink({ status: 403 })).toBe(true)
    expect(needsFreshLink({ status: 404 })).toBe(true)
    expect(needsFreshLink({ status: 200 })).toBe(false)
  })

  it('opens a valid link without refreshing', async () => {
    const win = { open: vi.fn() }
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true })
    const refresh = vi.fn()

    expect(await openFreshSignedUrl('https://signed.test/1', refresh, win, fetchImpl)).toBe(true)
    expect(fetchImpl).toHaveBeenCalledOnce()
    expect(refresh).not.toHaveBeenCalled()
    expect(win.open).toHaveBeenCalledWith('https://signed.test/1', '_blank', 'noopener')
  })

  it('requests a fresh link once on 403 and opens it', async () => {
    const win = { open: vi.fn() }
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 403 })
      .mockResolvedValueOnce({ ok: true, status: 200 })
    const refresh = vi.fn().mockResolvedValue('https://signed.test/fresh')

    expect(await openFreshSignedUrl('https://signed.test/old', refresh, win, fetchImpl)).toBe(true)
    expect(refresh).toHaveBeenCalledOnce()
    expect(fetchImpl).toHaveBeenLastCalledWith('https://signed.test/fresh', { cache: 'no-store' })
    expect(win.open).toHaveBeenCalledWith('https://signed.test/fresh', '_blank', 'noopener')
  })

  it('fails without retrying on non-expiry errors or when refresh is unavailable', async () => {
    const win = { open: vi.fn() }
    const refresh = vi.fn()

    expect(await openFreshSignedUrl(
      'https://signed.test/1', refresh, win,
      vi.fn().mockResolvedValue({ ok: false, status: 422 }),
    )).toBe(false)
    expect(refresh).not.toHaveBeenCalled()

    expect(await openFreshSignedUrl(
      'https://signed.test/old', null, win,
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    )).toBe(false)
    expect(win.open).not.toHaveBeenCalled()
  })

  it('does not open an empty url', () => {
    const win = { open: vi.fn() }
    expect(openSignedUrl(null, win)).toBe(false)
    expect(win.open).not.toHaveBeenCalled()
  })
})
