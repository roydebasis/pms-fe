import { ref } from 'vue'
import { platformResources } from '@zoniq/shared/api'
import { clearToken, getToken, setToken, setUnauthenticatedHandler } from '@zoniq/shared/api/token'

export const isAuthenticated = ref(Boolean(getToken('platform')))
export const currentAdmin = ref(null)
export const abilities = ref([])
export const isLoggingOut = ref(false)

function applySession(data) {
  if (!data?.token) return
  setToken('platform', data.token)
  currentAdmin.value = data.admin ?? null
  abilities.value = Array.isArray(data.abilities) ? data.abilities : []
  isLoggingOut.value = false
  isAuthenticated.value = true
}

export async function login({ email, password }) {
  const data = await platformResources.auth.login({ email, password })
  applySession(data)
  return data
}

export function can(ability) {
  return abilities.value.includes(ability)
}

// Restore admin + abilities after a page reload. The platform token is the only
// thing persisted, so `/me` re-hydrates the in-memory session.
let restoring = null
export async function ensureSession() {
  if (!isAuthenticated.value) return null
  if (abilities.value.length) return currentAdmin.value
  if (!restoring) {
    restoring = platformResources.platform
      .me()
      .then((data) => {
        currentAdmin.value = data ?? null
        abilities.value = Array.isArray(data?.abilities) ? data.abilities : []
        return currentAdmin.value
      })
      .catch(() => null)
      .finally(() => {
        restoring = null
      })
  }
  return restoring
}

export function clearSession() {
  clearToken('platform')
  currentAdmin.value = null
  abilities.value = []
  isAuthenticated.value = false
}

export async function logout() {
  isLoggingOut.value = true
  try {
    if (getToken('platform')) await platformResources.auth.logout()
  } finally {
    // Even a failed logout must not leave a usable token behind.
    clearSession()
  }
}

setUnauthenticatedHandler(clearSession)
