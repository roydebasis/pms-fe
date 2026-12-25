import { defineConfig } from '@playwright/test'

const devServers = [
  { command: 'npm run dev -- --port 5173', url: 'http://127.0.0.1:5173/staff/', name: 'staff' },
  { command: 'npm run dev:renter -- --port 5174', url: 'http://127.0.0.1:5174/renter/', name: 'renter' },
  { command: 'npm run dev:platform -- --port 5175', url: 'http://127.0.0.1:5175/platform/', name: 'platform' },
]

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
  },
  webServer: devServers.map((server) => ({
    ...server,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  })),
})
