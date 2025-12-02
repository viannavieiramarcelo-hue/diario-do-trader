// src/preload/index.js

import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // CRUD de Trades
  addTrade: (tradeData) => ipcRenderer.invoke('add-trade', tradeData),
  updateTrade: (tradeData) => ipcRenderer.invoke('update-trade', tradeData),
  getTrades: () => ipcRenderer.invoke('get-trades'),
  deleteTrade: (tradeId) => ipcRenderer.invoke('delete-trade', tradeId),

  // Utilitários de Mídia
  runGarbageCollector: () => ipcRenderer.invoke('run-garbage-collector'),
  getMediaStats: () => ipcRenderer.invoke('get-media-stats'),

  // Sistema de Backup (NOVO)
  backup: {
    create: () => ipcRenderer.invoke('backup-create'),
    list: () => ipcRenderer.invoke('backup-list'),
    restore: (backupPath) => ipcRenderer.invoke('backup-restore', backupPath),
    verify: (backupPath) => ipcRenderer.invoke('backup-verify', backupPath),
    stats: () => ipcRenderer.invoke('backup-stats')
  },

  // Logger
  log: (level, message, meta = {}) => ipcRenderer.send('log', { level, message, meta })
}

try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error('Erro ao expor API:', error)
}
