import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { aliases } from './vite.aliases.mjs'

export default defineConfig({
  plugins: [tailwindcss(), vue()],
  resolve: { alias: aliases },
  server: {
    port: 5173,
    // Ignore generated/locked archives so the file watcher cannot crash
    // with EBUSY when an external tool holds them open on Windows.
    watch: {
      ignored: ['**/*.zip', '**/dist/**'],
    },
  },
  // Vitest inherits the `@` alias and plugins from this config.
  test: {
    environment: 'happy-dom',
    // Same origin as the mocked API so happy-dom does not issue a CORS
    // preflight that MSW has no handler for.
    environmentOptions: { happyDOM: { url: 'http://localhost:8000/' } },
    // Reuse workers between files while keeping per-file module isolation.
    pool: 'vmThreads',
    setupFiles: ['./tests/setup.js'],
    // Playwright E2E specs live under tests/e2e and use their own runner.
    exclude: ['**/node_modules/**', '**/dist/**', '**/tests/e2e/**'],
    clearMocks: true,
    restoreMocks: true,
  },
})
