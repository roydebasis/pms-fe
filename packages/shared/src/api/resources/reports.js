// Paths: staff /reports/* (read-only). Filters: from, to, optional property_id.
export function createReportsResource(api) {
  return {
    monthlyIncome: (query) => api.get('/reports/monthly-income', { query }),
    propertyIncome: (query) => api.get('/reports/property-income', { query }),
    incomeVsExpense: (query) => api.get('/reports/income-vs-expense', { query }),
    // Raw CSV/XLSX bytes — not the JSON envelope.
    export: (query) => api.get('/reports/export', { query, responseType: 'blob' }),
  }
}
