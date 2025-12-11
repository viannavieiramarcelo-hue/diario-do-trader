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
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { closeDatabase } from './database.js'
import logger from './logger.js'
import {
  initializeMediaDirectories,
  runGarbageCollector,
  PATHS
} from './mediaManager.js'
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
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0f1115',
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      webSecurity: true,
      devTools: true // Enable DevTools in production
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

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.diariotrader')

  // ========================================================================
  // Inicialização de Sistemas
  // ========================================================================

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
    optimizer.watchWindowShortcuts(window)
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
