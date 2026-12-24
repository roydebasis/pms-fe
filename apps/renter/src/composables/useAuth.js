import { ref } from 'vue'
import { renterResources } from '@zoniq/shared/api'
import { clearToken, getToken, setToken, setUnauthenticatedHandler } from '@zoniq/shared/api/token'

export const isAuthenticated = ref(Boolean(getToken('renter')))
export const currentTenant = ref(null)
export const isLoggingOut = ref(false)
export const verificationUrl = ref(null)

function applySession(data) {
  if (!data?.token) return
  setToken('renter', data.token)
  currentTenant.value = data.tenant ?? data.user ?? null
  verificationUrl.value = data.verification_url ?? null
  isLoggingOut.value = false
  isAuthenticated.value = true
}

/** Re-hydrate tenant identity from GET /auth/me on a fresh page load. */
export async function hydrateSessionFromApi() {
  if (!getToken('renter')) return null
  const data = await renterResources.auth.me()
  currentTenant.value = data?.tenant ?? null
  return data
}

export async function login({ email, password }) {
  const data = await renterResources.auth.login({ email, password })
  applySession(data)
  return data
}

export async function register(payload) {
  const data = await renterResources.auth.register(payload)
  applySession(data)
  return data
}

export function clearSession() {
  clearToken('renter')
  isAuthenticated.value = false
  currentTenant.value = null
  verificationUrl.value = null
}

export async function logout() {
  isLoggingOut.value = true
  try {
    if (getToken('renter')) await renterResources.auth.logout()
  } finally {
    // Even a failed logout must not leave a usable token behind.
    clearSession()
  }
}

setUnauthenticatedHandler(clearSession)
