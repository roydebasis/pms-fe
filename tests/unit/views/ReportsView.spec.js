import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const store = {
  report: { type: 'monthly-income', columns: ['period', 'income'], rows: [{ period: '2026-11', income: 100 }], totals: { income: 100 } },
  orgProperties: [],
  isLoading: vi.fn(() => false),
  isLoaded: vi.fn(() => true),
  apiError: vi.fn(() => null),
  loadReport: vi.fn().mockResolvedValue({}),
  exportReport: vi.fn().mockResolvedValue(new Blob(['a,b'], { type: 'text/csv' })),
  loadProperties: vi.fn().mockResolvedValue([]),
}

vi.mock('@/stores/app', () => ({ useAppStore: () => store }))
vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual('vue-i18n')
  return { ...actual, useI18n: () => ({ t: (key) => key }) }
})

const { default: ReportsView } = await import('@/views/ReportsView.vue')

function render() {
  return mount(ReportsView, {
    global: { stubs: { PageState: { template: '<div />' } } },
  })
}

beforeEach(() => vi.clearAllMocks())

describe('ReportsView', () => {
  it('runs the pinned report on mount', async () => {
    render()
    await flushPromises()
    expect(store.loadReport).toHaveBeenCalledWith('monthly-income', expect.objectContaining({ from: expect.any(String), to: expect.any(String) }))
  })

  it('renders columns, rows and totals', () => {
    const wrapper = render()
    expect(wrapper.text()).toContain('reports.period')
    expect(wrapper.text()).toContain('2026-11')
  })

  it('requests a CSV export with the report type', async () => {
    const wrapper = render()
    const buttons = wrapper.findAll('button').filter((b) => b.text() === 'reports.exportCsv')
    await buttons[0].trigger('click')
    await flushPromises()
    expect(store.exportReport).toHaveBeenCalledWith(expect.objectContaining({ type: 'monthly-income', format: 'csv' }))
  })
})
