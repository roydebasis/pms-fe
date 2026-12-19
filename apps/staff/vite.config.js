import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { aliases } from '../../vite.aliases.mjs'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  // Env files live at the workspace root (README/.env.example), not in the app.
  envDir: fileURLToPath(new URL('../..', import.meta.url)),
  base: '/staff/',
  plugins: [tailwindcss(), vue()],
  resolve: { alias: aliases },
  build: {
    outDir: fileURLToPath(new URL('../../dist/staff', import.meta.url)),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    watch: { ignored: ['**/*.zip', '**/dist/**'] },
  },
})
