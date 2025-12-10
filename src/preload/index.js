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

  // Sistema de Backup
  backup: {
    create: () => ipcRenderer.invoke('backup-create'),
    list: () => ipcRenderer.invoke('backup-list'),
    restore: (backupPath) => ipcRenderer.invoke('backup-restore', backupPath),
    verify: (backupPath) => ipcRenderer.invoke('backup-verify', backupPath),
    stats: () => ipcRenderer.invoke('backup-stats')
  },

  // Sistema Fiscal (DARF)
  fiscal: {
    getAll: () => ipcRenderer.invoke('darf-get-all'),
    get: (monthKey, tipo) => ipcRenderer.invoke('darf-get', { monthKey, tipo }),
    getByYear: (year) => ipcRenderer.invoke('darf-get-by-year', year),
    getPending: () => ipcRenderer.invoke('darf-get-pending'),
    save: (paymentData) => ipcRenderer.invoke('darf-save', paymentData),
    markPaid: (monthKey, tipo, valorPago, dataPagamento) =>
      ipcRenderer.invoke('darf-mark-paid', { monthKey, tipo, valorPago, dataPagamento }),
    updateOverdue: () => ipcRenderer.invoke('darf-update-overdue'),
    delete: (monthKey, tipo) => ipcRenderer.invoke('darf-delete', { monthKey, tipo }),
    summary: (year) => ipcRenderer.invoke('darf-summary', year)
  },

  // Logger
  log: (level, message, meta = {}) => ipcRenderer.send('log', { level, message, meta })
}

try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error('Erro ao expor API:', error)
}
