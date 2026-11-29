import { createApiClient } from './client'
import {
  createPlatformResources,
  createRenterResources,
  createStaffResources,
} from './resources'
import { getToken, handleUnauthenticated } from './token'

// Live-only: every surface client reads the runtime base URL directly.
const baseUrl = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')

function clientFor(surface, suffix = '') {
  return createApiClient({
    baseUrl: `${baseUrl}${suffix}`,
    surface,
    token: () => getToken(surface),
    onUnauthenticated: handleUnauthenticated,
  })
}

export const staffApi = clientFor('staff')
export const renterApi = clientFor('renter', '/renter')
export const platformApi = clientFor('platform', '/platform')

export const staffResources = createStaffResources(staffApi)
export const renterResources = createRenterResources(renterApi)
export const platformResources = createPlatformResources(platformApi)
