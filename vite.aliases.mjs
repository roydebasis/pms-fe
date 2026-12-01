import { fileURLToPath, URL } from 'node:url'

// Single source of truth for Vite/Vitest aliases across the root test config
// and each app's build config. Paths are relative to this file at the repo root.
export const aliases = {
  '@': fileURLToPath(new URL('./apps/staff/src', import.meta.url)),
  '@renter': fileURLToPath(new URL('./apps/renter/src', import.meta.url)),
  '@platform': fileURLToPath(new URL('./apps/platform/src', import.meta.url)),
  '@zoniq/shared': fileURLToPath(new URL('./packages/shared/src', import.meta.url)),
}
