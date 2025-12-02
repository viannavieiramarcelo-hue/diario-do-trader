// src/main/index.js
import { app, shell, BrowserWindow, ipcMain, protocol, session } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import db, { closeDatabase } from './database.js'
import logger from './logger.js'
import {
  initializeMediaDirectories,
  saveMediaFile,
  loadMediaFile,
  markFileForDeletion,
  runGarbageCollector,
  getMediaStats,
  PATHS
} from './mediaManager.js'
import { runMigration, needsMigration } from './migrations.js'
import {
  initializeBackupSystem,
  createBackup,
  listBackups,
  restoreBackup,
  verifyBackupIntegrity,
  getBackupStats,
  scheduleAutoBackup
} from './database/backupSystem.js'
import { validateTrade, validateTradeId } from './validation/tradeValidator.js'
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
      webSecurity: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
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

// Helper para padronizar respostas IPC
const ipcResponse = (promise) => {
  return promise
    .then((res) => ({ success: true, ...res }))
    .catch((err) => {
      console.error('[IPC ERROR]', err)
      return {
        success: false,
        message: err.message || 'Erro desconhecido no servidor.',
        errors: err.errors || null
      }
    })
}

// Promisified DB Helpers
const dbRun = (sql, params) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err)
      else resolve({ lastID: this.lastID, changes: this.changes })
    })
  })

const dbGet = (sql, params) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err)
      else resolve(row)
    })
  })

const dbAll = (sql, params) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err)
      else resolve(rows)
    })
  })

app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.diariotrader')

  // ========================================================================
  // Inicialização de Sistemas
  // ========================================================================

  // Inicializa diretórios de mídia
  try {
    await initializeMediaDirectories()
    console.log('✓ Diretórios de mídia inicializados com sucesso')
  } catch (error) {
    console.error('❌ Erro ao inicializar diretórios de mídia:', error)
  }

  // Verifica e executa migração de mídia Base64 → Filesystem
  try {
    const shouldMigrate = await needsMigration()
    if (shouldMigrate) {
      console.log('⏳ Detectada necessidade de migração de mídia...')
      const result = await runMigration()
      console.log(`✓ Migração concluída: ${result.migrated} migrados, ${result.errors} erros`)
    }
  } catch (error) {
    console.error('❌ Erro durante migração de mídia:', error)
  }

  // Inicializa sistema de backup
  try {
    await initializeBackupSystem()
    // Agenda backups automáticos (24h)
    scheduleAutoBackup()
  } catch (error) {
    console.error('❌ Erro ao inicializar sistema de backup:', error)
  }

  // Agenda garbage collector para rodar a cada 24h
  setInterval(
    async () => {
      console.log('⏰ Executando Garbage Collector agendado...')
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
      console.error('Erro ao servir mídia:', error)
      return new Response('Internal Server Error', { status: 500 })
    }
  })

  // ========================================================================
  // IPC Handlers - CRUD de Trades (COM VALIDAÇÃO)
  // ========================================================================

  ipcMain.handle('add-trade', async (_, tradeData) => {
    return ipcResponse(
      (async () => {
        // VALIDAÇÃO: Valida dados antes de processar
        const validation = validateTrade(tradeData)

        if (!validation.valid) {
          throw {
            message: 'Erro de validação',
            errors: validation.errors
          }
        }

        // Usa dados sanitizados
        const processedData = { ...validation.sanitized }

        // Processa mídia antes de salvar
        if (tradeData.path_imagem && tradeData.path_imagem.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_imagem, 'image')
          if (result.success) {
            processedData.path_imagem = result.path
          }
        }

        if (tradeData.path_video && tradeData.path_video.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_video, 'video')
          if (result.success) {
            processedData.path_video = result.path
          }
        }

        const sql = `
          INSERT INTO trades (
            categoria, ativo, tipo_ativo, setup, tipo_operacao, tipo_ordem, tempo_grafico,
            preco_entrada, preco_saida, preco_stop, preco_alvo, qtd_contratos, valor_tick,
            custo_operacional, irrf_descontado, datetime_entrada, datetime_saida,
            path_imagem, path_video, contexto, execucao, aprendizado
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `

        const params = [
          processedData.categoria,
          processedData.ativo,
          processedData.tipo_ativo,
          processedData.setup,
          processedData.tipo_operacao,
          processedData.tipo_ordem,
          processedData.tempo_grafico,
          processedData.preco_entrada,
          processedData.preco_saida,
          processedData.preco_stop,
          processedData.preco_alvo,
          processedData.qtd_contratos,
          processedData.valor_tick,
          processedData.custo_operacional,
          processedData.irrf_descontado,
          processedData.datetime_entrada,
          processedData.datetime_saida,
          processedData.path_imagem,
          processedData.path_video,
          processedData.contexto,
          processedData.execucao,
          processedData.aprendizado
        ]

        const result = await dbRun(sql, params)
        return { data: { id: result.lastID } }
      })()
    )
  })

  ipcMain.handle('update-trade', async (_, tradeData) => {
    return ipcResponse(
      (async () => {
        // VALIDAÇÃO: Valida ID
        const idValidation = validateTradeId(tradeData.id)
        if (!idValidation.valid) {
          throw { message: idValidation.error }
        }

        // VALIDAÇÃO: Valida dados
        const validation = validateTrade(tradeData)
        if (!validation.valid) {
          throw {
            message: 'Erro de validação',
            errors: validation.errors
          }
        }

        // Busca trade antigo para comparar paths de mídia
        const oldTrade = await dbGet('SELECT path_imagem, path_video FROM trades WHERE id = ?', [
          tradeData.id
        ])

        const processedData = { ...validation.sanitized }

        // Processa imagem
        if (tradeData.path_imagem && tradeData.path_imagem.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_imagem, 'image')
          if (result.success) {
            processedData.path_imagem = result.path
            if (oldTrade?.path_imagem && !oldTrade.path_imagem.startsWith('data:')) {
              await markFileForDeletion(oldTrade.path_imagem)
            }
          }
        } else if (
          !tradeData.path_imagem &&
          oldTrade?.path_imagem &&
          !oldTrade.path_imagem.startsWith('data:')
        ) {
          await markFileForDeletion(oldTrade.path_imagem)
        }

        // Processa vídeo
        if (tradeData.path_video && tradeData.path_video.startsWith('data:')) {
          const result = await saveMediaFile(tradeData.path_video, 'video')
          if (result.success) {
            processedData.path_video = result.path
            if (oldTrade?.path_video && !oldTrade.path_video.startsWith('data:')) {
              await markFileForDeletion(oldTrade.path_video)
            }
          }
        } else if (
          !tradeData.path_video &&
          oldTrade?.path_video &&
          !oldTrade.path_video.startsWith('data:')
        ) {
          await markFileForDeletion(oldTrade.path_video)
        }

        const sql = `
          UPDATE trades SET
            categoria=?, ativo=?, tipo_ativo=?, setup=?, tipo_operacao=?,
            tipo_ordem=?, tempo_grafico=?, preco_entrada=?, preco_saida=?, preco_stop=?,
            preco_alvo=?, qtd_contratos=?, valor_tick=?, custo_operacional=?, irrf_descontado=?,
            datetime_entrada=?, datetime_saida=?, path_imagem=?, path_video=?,
            contexto=?, execucao=?, aprendizado=?
          WHERE id = ?
        `

        const params = [
          processedData.categoria,
          processedData.ativo,
          processedData.tipo_ativo,
          processedData.setup,
          processedData.tipo_operacao,
          processedData.tipo_ordem,
          processedData.tempo_grafico,
          processedData.preco_entrada,
          processedData.preco_saida,
          processedData.preco_stop,
          processedData.preco_alvo,
          processedData.qtd_contratos,
          processedData.valor_tick,
          processedData.custo_operacional,
          processedData.irrf_descontado,
          processedData.datetime_entrada,
          processedData.datetime_saida,
          processedData.path_imagem,
          processedData.path_video,
          processedData.contexto,
          processedData.execucao,
          processedData.aprendizado,
          tradeData.id
        ]

        await dbRun(sql, params)
        return { data: { id: tradeData.id } }
      })()
    )
  })

  ipcMain.handle('get-trades', async () => {
    return ipcResponse(
      (async () => {
        const rows = await dbAll('SELECT * FROM trades ORDER BY datetime_entrada DESC')

        // Para cada trade, se o path não for Base64, carrega do filesystem
        const tradesWithMedia = await Promise.all(
          rows.map(async (trade) => {
            const processedTrade = { ...trade }

            // Carrega imagem se for path de arquivo
            if (trade.path_imagem && !trade.path_imagem.startsWith('data:')) {
              const result = await loadMediaFile(trade.path_imagem)
              if (result.success) {
                processedTrade.path_imagem = result.data
              }
            }

            // Carrega vídeo se for path de arquivo
            if (trade.path_video && !trade.path_video.startsWith('data:')) {
              const result = await loadMediaFile(trade.path_video)
              if (result.success) {
                processedTrade.path_video = result.data
              }
            }

            return processedTrade
          })
        )

        return { data: tradesWithMedia }
      })()
    )
  })

  ipcMain.handle('delete-trade', async (_, tradeId) => {
    return ipcResponse(
      (async () => {
        // VALIDAÇÃO: Valida ID
        const validation = validateTradeId(tradeId)
        if (!validation.valid) {
          throw { message: validation.error }
        }

        // Busca paths de mídia antes de deletar
        const trade = await dbGet('SELECT path_imagem, path_video FROM trades WHERE id = ?', [
          tradeId
        ])

        // Marca arquivos para exclusão
        if (trade?.path_imagem && !trade.path_imagem.startsWith('data:')) {
          await markFileForDeletion(trade.path_imagem)
        }
        if (trade?.path_video && !trade.path_video.startsWith('data:')) {
          await markFileForDeletion(trade.path_video)
        }

        // Deleta trade do banco
        await dbRun('DELETE FROM trades WHERE id = ?', [tradeId])
        return { data: { deleted: tradeId } }
      })()
    )
  })

  // ========================================================================
  // IPC Handlers - Utilitários de Mídia
  // ========================================================================

  ipcMain.handle('run-garbage-collector', async () => {
    return ipcResponse(runGarbageCollector())
  })

  ipcMain.handle('get-media-stats', async () => {
    return ipcResponse(getMediaStats())
  })

  // ========================================================================
  // IPC Handlers - Sistema de Backup
  // ========================================================================

  ipcMain.handle('backup-create', async () => {
    return ipcResponse(createBackup())
  })

  ipcMain.handle('backup-list', async () => {
    return ipcResponse(
      (async () => {
        const backups = await listBackups()
        return { data: backups }
      })()
    )
  })

  ipcMain.handle('backup-restore', async (_, backupPath) => {
    return ipcResponse(restoreBackup(backupPath))
  })

  ipcMain.handle('backup-verify', async (_, backupPath) => {
    return ipcResponse(verifyBackupIntegrity(backupPath))
  })

  ipcMain.handle('backup-stats', async () => {
    return ipcResponse(
      (async () => {
        const stats = await getBackupStats()
        return { data: stats }
      })()
    )
  })

  // ========================================================================
  // Criação da Janela Principal
  // ========================================================================

  // IPC Handler para logs do Renderer
  ipcMain.on('log', (event, { level, message, meta }) => {
    logger.log(level, `[Renderer] ${message}`, meta)
  })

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
    console.error('Erro ao fechar banco de dados:', error)
  }
  app.exit(0)
})
