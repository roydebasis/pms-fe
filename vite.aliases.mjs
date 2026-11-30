import { fileURLToPath, URL } from 'node:url'

// Single source of truth for Vite/Vitest aliases across the root test config
// and each app's build config. Paths are relative to this file at the repo root.
export const aliases = {
  '@/components/BaseModal.vue': fileURLToPath(new URL('./packages/shared/src/components/BaseModal.vue', import.meta.url)),
  '@/components/DetailDrawer.vue': fileURLToPath(new URL('./packages/shared/src/components/DetailDrawer.vue', import.meta.url)),
  '@/components/StatCard.vue': fileURLToPath(new URL('./packages/shared/src/components/StatCard.vue', import.meta.url)),
  '@/components/StatusBadge.vue': fileURLToPath(new URL('./packages/shared/src/components/StatusBadge.vue', import.meta.url)),
  '@/components/PageState.vue': fileURLToPath(new URL('./packages/shared/src/components/PageState.vue', import.meta.url)),
  '@/components/PaginationBar.vue': fileURLToPath(new URL('./packages/shared/src/components/PaginationBar.vue', import.meta.url)),
  '@': fileURLToPath(new URL('./apps/staff/src', import.meta.url)),
  '@zoniq/shared': fileURLToPath(new URL('./packages/shared/src', import.meta.url)),
}
