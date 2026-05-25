/** Mock Jest — simula backend Electron sem carregar adapters com import.meta. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const api = {
  addTrade: ok,
  updateTrade: ok,
  getTrades: emptyList,
  getDistinctSetups: emptyList,
  deleteTrade: ok,
  toggleFavorite: ok,
  getTradeMedia: ok,
  openImageInEditor: ok,
  runGarbageCollector: ok,
  getMediaStats: ok,
  backup: {
    create: ok,
    list: emptyList,
    restore: ok,
    verify: ok,
    stats: ok
  },
  pregaoFiscal: {
    getAll: () => ok({}),
    get: ok,
    recalculate: ok,
    setManual: ok,
    resetAuto: ok
  },
  fiscal: {
    getAll: emptyList,
    get: ok,
    getByYear: emptyList,
    getPending: emptyList,
    save: ok,
    markPaid: ok,
    updateOverdue: ok,
    delete: ok,
    summary: ok
  },
  settings: {
    get: jest.fn().mockResolvedValue({ success: true, data: null }),
    set: jest.fn().mockResolvedValue({ success: true }),
    getAll: jest.fn().mockResolvedValue({ success: true, data: {} }),
    reset: ok,
    selectBackupFolder: ok,
    confirmBackupFolder: ok,
    migrateBackups: ok,
    getBackupFolder: ok,
    exportFull: ok,
    importFull: ok,
    clearDatabase: ok,
    createFullBackup: ok,
    listAllBackups: emptyList,
    getBackupStats: ok
  },
  app: { restart: ok },
  atlas: {
    analyzeTrade: ok,
    generateWeeklyReport: ok,
    chat: ok
  },
  imports: {
    selectCsv: ok,
    parseProfitCsv: emptyList,
    bulkCreate: ok
  },
  log: jest.fn()
}

export const apiRuntime = {
  mode: 'electron',
  isElectron: () => true,
  isWeb: () => false
}

export const getRuntime = () => 'electron'
export const isElectronRuntime = () => true
export const isWebRuntime = () => false
