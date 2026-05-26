import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const rootDir = dirname(fileURLToPath(import.meta.url))

/** Build web do Diário do Trader (Vite + React). */
export default defineConfig(({ mode }) => ({
  root: rootDir,
  resolve: {
    alias: {
      '@shared': resolve(rootDir, 'src/shared')
    }
  },
  plugins: [react()],
  server: {
    port: 5173,
    open: false
  },
  preview: {
    port: 4173
  },
  build: {
    outDir: resolve(rootDir, 'dist-web'),
    emptyOutDir: true,
    // Produção: sem source maps (evita vazamento de código no deploy).
    sourcemap: mode !== 'production'
  }
}))
