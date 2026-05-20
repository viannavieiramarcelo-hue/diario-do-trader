// src/preload/index.js

import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // CRUD de Trades
  addTrade: (tradeData) => ipcRenderer.invoke('add-trade', tradeData),
  updateTrade: (tradeData) => ipcRenderer.invoke('update-trade', tradeData),
  getTrades: () => ipcRenderer.invoke('get-trades'),
  getDistinctSetups: () => ipcRenderer.invoke('trades-get-distinct-setups'),
  deleteTrade: (tradeId) => ipcRenderer.invoke('delete-trade', tradeId),
  toggleFavorite: (id, isFavorite) =>
    ipcRenderer.invoke('trade-toggle-favorite', { id, isFavorite }),
  getTradeMedia: (tradeId, type) => ipcRenderer.invoke('get-trade-media', { tradeId, type }),
  openImageInEditor: (tradeId) => ipcRenderer.invoke('open-image-in-editor', tradeId),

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

  // IRRF por pregão (dia)
  pregaoFiscal: {
    getAll: () => ipcRenderer.invoke('pregao-fiscal-get-all'),
    get: (dateKey) => ipcRenderer.invoke('pregao-fiscal-get', dateKey),
    recalculate: (dateKey) => ipcRenderer.invoke('pregao-fiscal-recalculate', dateKey),
    setManual: (dateKey, irrfRetido) =>
      ipcRenderer.invoke('pregao-fiscal-set-manual', { dateKey, irrfRetido }),
    resetAuto: (dateKey) => ipcRenderer.invoke('pregao-fiscal-reset-auto', dateKey)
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

  // Sistema de Configurações
  settings: {
    // Preferências
    get: (key) => ipcRenderer.invoke('settings-get', key),
    set: (key, value) => ipcRenderer.invoke('settings-set', { key, value }),
    getAll: () => ipcRenderer.invoke('settings-get-all'),
    reset: () => ipcRenderer.invoke('settings-reset'),

    // Pasta de Backup
    selectBackupFolder: () => ipcRenderer.invoke('settings-select-backup-folder'),
    confirmBackupFolder: (newPath) => ipcRenderer.invoke('settings-confirm-backup-folder', newPath),
    migrateBackups: (oldPath, newPath, action) =>
      ipcRenderer.invoke('settings-migrate-backups', { oldPath, newPath, action }),
    getBackupFolder: () => ipcRenderer.invoke('settings-get-backup-folder'),

    // Exportar / Importar
    exportFull: () => ipcRenderer.invoke('backup-export-full'),
    importFull: () => ipcRenderer.invoke('backup-import-full'),

    // Gerenciamento de Dados
    clearDatabase: () => ipcRenderer.invoke('database-clear'),
    createFullBackup: () => ipcRenderer.invoke('backup-create-full'),
    listAllBackups: () => ipcRenderer.invoke('backup-list-all'),
    getBackupStats: () => ipcRenderer.invoke('backup-get-stats')
  },

  // App Control
  app: {
    restart: () => ipcRenderer.invoke('app-restart')
  },

  // ATLAS (IA)
  atlas: {
    analyzeTrade: (narrativa) => ipcRenderer.invoke('atlas-analyze-trade', narrativa),
    generateWeeklyReport: (statsPayload) =>
      ipcRenderer.invoke('atlas-generate-weekly-report', statsPayload),
    chat: (payload) => ipcRenderer.invoke('atlas-chat', payload)
  },

  // Importação de relatórios de corretoras
  // Nome em plural ('imports') para evitar conflito com a palavra reservada 'import'
  imports: {
    selectCsv: () => ipcRenderer.invoke('import:select-csv'),
    parseProfitCsv: (filePath) => ipcRenderer.invoke('import:parse-profit-csv', filePath),
    bulkCreate: (trades) => ipcRenderer.invoke('import:bulk-create', trades)
  },

  // Logger
  log: (level, message, meta = {}) => ipcRenderer.send('log', { level, message, meta })
}

try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error('Erro ao expor API:', error)
}
