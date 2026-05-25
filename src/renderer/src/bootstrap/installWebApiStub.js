/**
 * Stub de `window.api` para rodar o renderer no browser (Vite) sem Electron.
 * Substituído gradualmente pela camada de serviços + Supabase (Fase 1.4+).
 */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

const DEFAULT_PREFERENCES = {
  backup_location: null,
  backup_interval_hours: 8,
  account_capital: 0,
  daily_risk_limit_pct: 0,
  gemini_api_key: '',
  stats_last_reviewed_at: null,
  stats_hidden_cards: [],
  atlas_setup_vocabulary: []
}

export function installWebApiStub() {
  if (typeof window === 'undefined' || window.api) return

  if (import.meta.env.DEV) {
    console.info(
      '[web] Stub window.api ativo — UI com dados vazios até integração Supabase (Fase 1.4+)'
    )
  }

  window.api = {
    addTrade: ok,
    updateTrade: ok,
    getTrades: emptyList,
    getDistinctSetups: emptyList,
    deleteTrade: ok,
    toggleFavorite: ok,
    getTradeMedia: () => Promise.resolve({ success: false, message: 'Mídia indisponível no modo web (stub).' }),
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
      getAll: () => Promise.resolve({ success: true, data: {} }),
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
      get: (key) => ok(DEFAULT_PREFERENCES[key] ?? null),
      set: ok,
      getAll: () => ok({ ...DEFAULT_PREFERENCES }),
      reset: ok,
      selectBackupFolder: () => ok({ canceled: true }),
      confirmBackupFolder: ok,
      migrateBackups: ok,
      getBackupFolder: ok,
      exportFull: () => Promise.resolve({ success: false, message: 'Export indisponível no modo web (stub).' }),
      importFull: () => Promise.resolve({ success: false, message: 'Import indisponível no modo web (stub).' }),
      clearDatabase: () => Promise.resolve({ success: false, message: 'Indisponível no modo web (stub).' }),
      createFullBackup: ok,
      listAllBackups: emptyList,
      getBackupStats: ok
    },

    app: {
      restart: ok
    },

    atlas: {
      analyzeTrade: () => Promise.resolve({ success: false, message: 'ATLAS indisponível no modo web (stub).' }),
      generateWeeklyReport: () =>
        Promise.resolve({ success: false, message: 'ATLAS indisponível no modo web (stub).' }),
      chat: () => Promise.resolve({ success: false, message: 'ATLAS indisponível no modo web (stub).' })
    },

    imports: {
      selectCsv: () => ok({ filePath: null }),
      parseProfitCsv: emptyList,
      bulkCreate: ok
    },

    log: () => {}
  }
}
