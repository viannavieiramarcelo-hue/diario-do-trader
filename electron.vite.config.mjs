import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

const sharedAlias = {
  '@shared': resolve('src/shared')
}

export default defineConfig(({ command }) => ({
  main: {
    resolve: {
      alias: sharedAlias
    },
    plugins: [externalizeDepsPlugin()],
    build: {
      minify: command === 'build' ? 'terser' : false,
      terserOptions:
        command === 'build'
          ? {
              compress: {
                drop_console: false, // Keep console for debugging
                drop_debugger: true
              }
            }
          : undefined
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      minify: command === 'build' ? 'terser' : false,
      terserOptions:
        command === 'build'
          ? {
              compress: {
                drop_console: true,
                drop_debugger: true
              }
            }
          : undefined
    }
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@shared': resolve('src/shared')
      }
    },
    plugins: [react()],
    build: {
      minify: command === 'build' ? 'terser' : false,
      terserOptions:
        command === 'build'
          ? {
              compress: {
                drop_console: true,
                drop_debugger: true
              }
            }
          : undefined
    }
  }
}))
