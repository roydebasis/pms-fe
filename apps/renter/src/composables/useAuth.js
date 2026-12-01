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

// No renter logout endpoint is pinned; clearing the local token is the only
// supported action.
export function logout() {
  isLoggingOut.value = true
  clearSession()
}

setUnauthenticatedHandler(clearSession)
