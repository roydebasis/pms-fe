import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { aliases } from '../../vite.aliases.mjs'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  envDir: fileURLToPath(new URL('../..', import.meta.url)),
  base: '/platform/',
  plugins: [tailwindcss(), vue()],
  resolve: { alias: aliases },
  build: {
    outDir: fileURLToPath(new URL('../../dist/platform', import.meta.url)),
    emptyOutDir: true,
  },
  server: { port: 5175 },
})
