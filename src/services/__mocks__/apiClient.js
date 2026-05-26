/** Mock Jest — simula API Supabase sem carregar adapters com import.meta. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const api = {
  addTrade: ok,
  updateTrade: ok,
  getTrades: emptyList,
  getDistinctSetups: emptyList,
  deleteTrade: ok,
  toggleFavorite: ok,
  runGarbageCollector: ok,
  getMediaStats: ok,
  pregaoFiscal: {
    getAll: emptyList,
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
    exportFull: ok
  },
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
  mode: 'web',
  isElectron: () => false,
  isWeb: () => true
}

export const getRuntime = () => 'web'
export const isElectronRuntime = () => false
export const isWebRuntime = () => true
