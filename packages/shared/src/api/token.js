// Tokens live outside the Pinia $state persistence payload, and each surface
// has its own key so a staff token can never be reused on renter/platform.

export const SURFACES = ['staff', 'renter', 'platform']

const storageKey = (surface) => `zoniq-token-${surface}`

function assertSurface(surface) {
  if (!SURFACES.includes(surface)) throw new Error(`Unknown API surface: ${surface}`)
}

export function getToken(surface) {
  assertSurface(surface)
  try {
    return localStorage.getItem(storageKey(surface)) || null
  } catch {
    return null
  }
}

export function setToken(surface, token) {
  assertSurface(surface)
  if (!token) return
  try {
    localStorage.setItem(storageKey(surface), token)
  } catch {
    // Storage may be blocked; the caller still updates in-memory auth state.
  }
}

export function clearToken(surface) {
  assertSurface(surface)
  try {
    localStorage.removeItem(storageKey(surface))
  } catch {
    // Ignore blocked storage; in-memory state is still cleared by the caller.
  }
}

export function clearAllTokens() {
  SURFACES.forEach(clearToken)
}

export function hasToken(surface) {
  return Boolean(getToken(surface))
}

// A single 401 from any surface client clears the session. Registered by
// useAuth so this module never imports Pinia or the auth composable.
let unauthenticatedHandler = null

export function setUnauthenticatedHandler(handler) {
  unauthenticatedHandler = handler
}

export function handleUnauthenticated() {
  unauthenticatedHandler?.()
}
