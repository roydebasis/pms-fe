// Paths: staff /dashboard/summary (F-36). The server owns the period and org scope.
export function createDashboardResource(api) {
  return {
    summary: () => api.get('/dashboard/summary'),
  }
}
