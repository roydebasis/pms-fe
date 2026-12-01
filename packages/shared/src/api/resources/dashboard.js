// Paths: staff /dashboard/summary (F-36). The server owns the period and org scope.
export function createDashboardResource(api) {
  return {
    summary: () => api.get('/dashboard/summary'),
  }
}

// Paths: renter /dashboard. Returns rent collected, outstanding dues,
// occupancy and the renter's own leases.
export function createRenterDashboardResource(api) {
  return () => api.get('/dashboard')
}
