import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const rootDir = dirname(fileURLToPath(import.meta.url))
const rendererRoot = resolve(rootDir, 'src/renderer')

/** Build web-only do renderer (paralelo ao pipeline Electron). */
export default defineConfig(({ mode }) => ({
  root: rendererRoot,
  envDir: rootDir,
  define: {
    'import.meta.env.VITE_APP_RUNTIME': JSON.stringify('web')
  },
  resolve: {
    alias: {
      '@renderer': resolve(rendererRoot, 'src'),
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
    sourcemap: mode !== 'production'
  }
}))
