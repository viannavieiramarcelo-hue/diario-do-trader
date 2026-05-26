import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

import { assertSupabaseBuildEnv } from './src/shared/supabase/supabaseEnv.js'

const rootDir = dirname(fileURLToPath(import.meta.url))

/** Build web do Diário do Trader (Vite + React). */
export default defineConfig(({ mode }) => {
  if (mode === 'production') {
    const env = loadEnv(mode, rootDir, '')
    assertSupabaseBuildEnv({
      url: env.VITE_SUPABASE_URL,
      anonKey: env.VITE_SUPABASE_ANON_KEY
    })
  }

  return {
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
  }
})

