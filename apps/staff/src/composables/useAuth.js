// Staff-surface auth: a real bearer token from the staff login/register payload.
import { ref } from 'vue'
import { staffResources } from '@zoniq/shared/api'
import { clearAllTokens, getToken, setToken, setUnauthenticatedHandler } from '@zoniq/shared/api/token'

// Auth is derived from a real staff bearer token; no demo flag remains.
export const isAuthenticated = ref(Boolean(getToken('staff')))
// Suppresses the global "session expired" toast during an intentional sign-out.
export const isLoggingOut = ref(false)
export const currentUser = ref(null)
export const activeOrganizationId = ref(null)
export const organizations = ref([])

function parseOrganizations(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}

function applyUserData(data) {
  isLoggingOut.value = false
  // The login payload only carries id/email; GET /auth/me supplies the full
  // user (name, phone, roles) when it re-hydrates a stored token.
  currentUser.value = data.user ?? {
    id: data.id,
    name: data.name,
    email: data.email,
    phone: data.phone,
  }
  organizations.value = parseOrganizations(data.organizations)
  activeOrganizationId.value = data.active_organization_id ?? organizations.value[0]?.id ?? null
  isAuthenticated.value = true
  return data
}

function applySession(data) {
  if (!data?.token) return null
  setToken('staff', data.token)
  return applyUserData(data)
}

/** Re-hydrate identity/session from GET /auth/me on a fresh page load. */
export async function hydrateSessionFromApi() {
  if (!getToken('staff')) return null
  const data = await staffResources.auth.me()
  return applyUserData(data)
}

/** Authenticate with POST /auth/login and store the Sanctum token. */
export async function login({ email, password }) {
  const data = await staffResources.auth.login({ email, password })
  return applySession(data)
}

/** Register a workspace owner with POST /auth/register and store the token. */
export async function register(payload) {
  const data = await staffResources.auth.register(payload)
  return applySession(data)
}

/** Clear local session state. Called by the global 401 handler and logout. */
export function clearSession() {
  clearAllTokens()
  isAuthenticated.value = false
  currentUser.value = null
  organizations.value = []
  activeOrganizationId.value = null
}

export async function logout() {
  isLoggingOut.value = true
  try {
    if (getToken('staff')) await staffResources.auth.logout()
  } finally {
    // Even a failed logout must not leave a usable token behind.
    clearSession()
  }
}

setUnauthenticatedHandler(clearSession)
