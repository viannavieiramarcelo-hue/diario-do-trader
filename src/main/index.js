// src/main/index.js

import { app, shell, BrowserWindow, ipcMain, protocol, session } from 'electron'
import { join } from 'path'
import fs from 'fs'
import path from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import db from './database.js'

// Definição do esquema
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
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      webSecurity: true // Segurança ativada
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

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.electron')

  // 1. CSP Permissiva para Mídia Local
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [
          "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: local-media:; media-src 'self' data: blob: local-media:;"
        ]
      }
    })
  })

  // 2. Protocolo Simplificado
  // Transforma "local-media://C:/Users/..." em "C:/Users/..."
  protocol.registerFileProtocol(LOCAL_MEDIA_SCHEME, (request, callback) => {
    const url = request.url.replace(`${LOCAL_MEDIA_SCHEME}://`, '')
    try {
      const decodedPath = decodeURIComponent(url)
      callback({ path: decodedPath })
    } catch (error) {
      console.error('Erro protocolo:', error)
      callback({ error: -6 })
    }
  })

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })

  // --- CRUD ---

  ipcMain.handle('add-trade', (event, tradeData) => {
    const colunas = [
      'categoria', 'ativo', 'tipo_ativo', 'valor_tick', 'qtd_contratos',
      'tipo_operacao', 'tipo_ordem', 'tempo_grafico', 'datetime_entrada',
      'datetime_saida', 'preco_entrada', 'preco_saida', 'preco_alvo',
      'preco_stop', 'custo_operacional', 'irrf_descontado', 'path_imagem',
      'path_video', 'setup', 'contexto', 'execucao', 'aprendizado'
    ]
    const placeholders = colunas.map(() => '?').join(', ')
    const valores = colunas.map(col => tradeData[col])
    const sql = `INSERT INTO trades (${colunas.join(', ')}) VALUES (${placeholders})`
    
    return new Promise((resolve, reject) => {
      db.run(sql, valores, function (err) {
        if (err) reject({ success: false, message: err.message })
        else resolve({ success: true, message: 'Trade salvo!', id: this.lastID })
      })
    })
  })

  ipcMain.handle('update-trade', (event, tradeData) => {
    const { id, ...data } = tradeData; 
    const colunas = [
      'categoria', 'ativo', 'tipo_ativo', 'valor_tick', 'qtd_contratos',
      'tipo_operacao', 'tipo_ordem', 'tempo_grafico', 'datetime_entrada',
      'datetime_saida', 'preco_entrada', 'preco_saida', 'preco_alvo',
      'preco_stop', 'custo_operacional', 'irrf_descontado', 'path_imagem',
      'path_video', 'setup', 'contexto', 'execucao', 'aprendizado'
    ]
    const setClause = colunas.map(col => `${col} = ?`).join(', ')
    const valores = colunas.map(col => data[col])
    valores.push(id)

    const sql = `UPDATE trades SET ${setClause} WHERE id = ?`

    return new Promise((resolve, reject) => {
      db.run(sql, valores, function (err) {
        if (err) reject({ success: false, message: err.message })
        else resolve({ success: true, message: 'Trade atualizado!' })
      })
    })
  })
  
  ipcMain.handle('get-trades', () => {
      const sql = "SELECT * FROM trades ORDER BY datetime_entrada DESC";
      return new Promise((resolve, reject) => {
        db.all(sql, [], (err, rows) => {
          if (err) reject({ success: false, message: err.message });
          else resolve({ success: true, data: rows });
        });
      });
    });
    
  ipcMain.handle('delete-trade', (event, tradeId) => {
      const sql = "DELETE FROM trades WHERE id = ?";
      return new Promise((resolve, reject) => {
        db.run(sql, [tradeId], function (err) {
          if (err) reject({ success: false, message: err.message });
          else resolve({ success: true, message: 'Excluído com sucesso!' });
        });
      });
    });

  // Mantido para compatibilidade, caso ainda exista algum path antigo
  ipcMain.handle('image-to-base64', () => null)
}) 

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})