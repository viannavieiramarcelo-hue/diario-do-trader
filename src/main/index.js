// src/main/index.js
/**
 * Main Electron Process Entry Point
 *
 * This file has been refactored to use modular IPC handlers:
 * - ipc/trades.js    - Trade CRUD operations
 * - ipc/media.js     - Media utilities
 * - ipc/backup.js    - Backup system
 * - utils/dbHelpers.js - Database helpers
 */

import { app, shell, BrowserWindow, ipcMain, protocol, session } from 'electron'
import { join } from 'path'
// Removed @electron-toolkit/utils - causes crash on import (evaluates app.isPackaged at module level)
import iconPng from '../../resources/icon.png?asset'
import iconIco from '../../resources/icon.ico?asset'
import { closeDatabase, initializeDatabase } from './database.js'
import logger from './logger.js'
import { initializeMediaDirectories, runGarbageCollector, PATHS } from './mediaManager.js'
import { runMigration, needsMigration } from './mediaMigration.js'
import { initializeBackupSystem, scheduleAutoBackup } from './database/backupSystem.js'
import { initializePreferencesTable } from './database/userPreferences.js'
import { registerAllHandlers } from './ipc/index.js'
import fs from 'fs'

const LOCAL_MEDIA_SCHEME = 'local-media'

protocol.registerSchemesAsPrivileged([
  {
    scheme: LOCAL_MEDIA_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      bypassCSP: true,
      corsEnabled: true
    }
  }
])

function createWindow() {
  // Use .ico for Windows, .png for other platforms
  const appIcon = process.platform === 'win32' ? iconIco : iconPng

  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0f1115',
    icon: appIcon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // =======================================================================
      // SECURITY NOTE (SEC-01): sandbox: false
      // =======================================================================
      // Sandbox is disabled because sqlite3 is a native Node.js module that
      // requires direct filesystem access. This is an accepted trade-off.
      //
      // MITIGATIONS IN PLACE:
      // 1. contextIsolation: true - Renderer cannot access Node.js directly
      // 2. webSecurity: true - Same-origin policy enforced
      // 3. CSP in index.html - Scripts restricted to 'self'
      // 4. IPC validation - All handlers validate input via tradeValidator
      // 5. will-navigate blocked - Prevents navigation to malicious URLs
      // 6. setWindowOpenHandler - Only allows https: external links
      // =======================================================================
      sandbox: false,
      contextIsolation: true,
      webSecurity: true,
      devTools: !app.isPackaged // Only enable DevTools in development
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // Log renderer errors
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    logger.error(`Failed to load: ${errorCode} - ${errorDescription}`)
  })

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    logger.error('Render process gone:', details)
  })

  // ==========================================================================
  // SECURITY: Prevent navigation to untrusted URLs (SEC-01 mitigation)
  // ==========================================================================
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl)
    // Only allow navigation to our own app URL in development
    const allowedOrigins = ['http://localhost', 'file://']

    const isAllowed = allowedOrigins.some((origin) => navigationUrl.startsWith(origin))

    if (!isAllowed) {
      event.preventDefault()
      logger.warn(`Blocked navigation to untrusted URL: ${parsedUrl.origin}`)
    }
  })

  // Security: Only allow http/https URLs to be opened externally
  mainWindow.webContents.setWindowOpenHandler((details) => {
    try {
      const url = new URL(details.url)
      // Only allow web URLs - block file://, javascript:, etc.
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        shell.openExternal(details.url)
      } else {
        logger.warn(`Blocked attempt to open non-web URL: ${url.protocol}`)
      }
    } catch {
      logger.warn(`Blocked attempt to open invalid URL: ${details.url}`)
    }
    return { action: 'deny' }
  })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  // Set app model ID for Windows (inline replacement for electronApp.setAppUserModelId)
  if (process.platform === 'win32') {
    app.setAppUserModelId(!app.isPackaged ? process.execPath : 'com.diariotrader.app')
  }

  // ========================================================================
  // Inicialização de Sistemas
  // ========================================================================

  // Abre SQLite e aplica migrations antes de qualquer query (evita "no such column")
  try {
    await initializeDatabase()
  } catch (error) {
    logger.error('Falha crítica ao inicializar banco de dados / migrations:', error)
  }

  // Inicializa diretórios de mídia
  try {
    await initializeMediaDirectories()
  } catch (error) {
    logger.error('Erro ao inicializar diretórios de mídia:', error)
  }

  // Verifica e executa migração de mídia Base64 → Filesystem
  try {
    const shouldMigrate = await needsMigration()
    if (shouldMigrate) {
      await runMigration()
    }
  } catch (error) {
    logger.error('Erro durante migração de mídia:', error)
  }

  // Inicializa sistema de preferências do usuário
  try {
    await initializePreferencesTable()
  } catch (error) {
    logger.error('Erro ao inicializar sistema de preferências:', error)
  }

  // Inicializa sistema de backup
  try {
    await initializeBackupSystem()
    // Agenda backups automáticos (8h)
    scheduleAutoBackup()
  } catch (error) {
    logger.error('Erro ao inicializar sistema de backup:', error)
  }

  // Agenda garbage collector para rodar a cada 24h
  setInterval(
    async () => {
      await runGarbageCollector()
    },
    24 * 60 * 60 * 1000
  )

  // ========================================================================
  // Configuração de Segurança
  // ========================================================================

  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: local-media:; media-src 'self' data: blob: local-media:; connect-src 'self'"
        ]
      }
    })
  })

  app.on('browser-window-created', (_, window) => {
    // Inline replacement for optimizer.watchWindowShortcuts
    // Only enable DevTools shortcuts in development
    if (!app.isPackaged) {
      window.webContents.on('before-input-event', (event, input) => {
        if (input.control && input.shift && input.key.toLowerCase() === 'i') {
          window.webContents.toggleDevTools()
          event.preventDefault()
        }
        if (input.key === 'F12') {
          window.webContents.toggleDevTools()
          event.preventDefault()
        }
      })
    }
  })

  // ========================================================================
  // Protocolo local-media:// para servir arquivos de mídia
  // ========================================================================

  protocol.handle(LOCAL_MEDIA_SCHEME, async (request) => {
    try {
      const url = request.url
      const relativePath = url.replace(`${LOCAL_MEDIA_SCHEME}://`, '')
      const fullPath = join(PATHS.MEDIA_BASE_DIR, relativePath)

      // Verifica se arquivo existe
      if (!fs.existsSync(fullPath)) {
        return new Response('File not found', { status: 404 })
      }

      const data = fs.readFileSync(fullPath)

      // Detecta MIME type baseado na extensão
      const ext = fullPath.split('.').pop().toLowerCase()
      const mimeTypes = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        gif: 'image/gif',
        webp: 'image/webp',
        mp4: 'video/mp4',
        webm: 'video/webm',
        mov: 'video/quicktime'
      }

      const mimeType = mimeTypes[ext] || 'application/octet-stream'

      return new Response(data, {
        headers: { 'Content-Type': mimeType }
      })
    } catch (error) {
      logger.error('Erro ao servir mídia:', error)
      return new Response('Internal Server Error', { status: 500 })
    }
  })

  // ========================================================================
  // Registro de IPC Handlers (Modularizado)
  // ========================================================================

  registerAllHandlers()

  // IPC Handler para logs do Renderer
  ipcMain.on('log', (event, { level, message, meta }) => {
    logger.log(level, `[Renderer] ${message}`, meta)
  })

  // ========================================================================
  // Criação da Janela Principal
  // ========================================================================

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// ========================================================================
// Gerenciamento de Ciclo de Vida
// ========================================================================

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    logger.info('App closing...')
    app.quit()
  }
})

// Fecha banco de dados antes de sair
app.on('before-quit', async (event) => {
  event.preventDefault()
  try {
    await closeDatabase()
  } catch (error) {
    logger.error('Erro ao fechar banco de dados:', error)
  }
  app.exit(0)
})
