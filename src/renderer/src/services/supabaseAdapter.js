/**
 * Adapter Supabase (Web) — stubs até Fase 2+ substituir por @supabase/supabase-js.
 */

import { DEFAULT_PREFERENCES } from './defaultPreferences.js'
import { emptyList, fail, ok } from './ipcResponse.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'

const WEB_STUB_MSG = 'Recurso ainda não migrado para Supabase.'

function createSupabaseAdapter() {
  if (process.env.NODE_ENV === 'development' && isSupabaseConfigured) {
    console.info('[api] Runtime web + Supabase configurado — stubs ativos até Fase 2+')
  }

  return {
    addTrade: ok,
    updateTrade: ok,
    getTrades: emptyList,
    getDistinctSetups: emptyList,
    deleteTrade: ok,
    toggleFavorite: ok,
    getTradeMedia: () => fail('Mídia indisponível no modo web (stub).'),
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
      get: (key) => ok(DEFAULT_PREFERENCES[key] ?? null),
      set: ok,
      getAll: () => ok({ ...DEFAULT_PREFERENCES }),
      reset: ok,
      selectBackupFolder: () => ok({ canceled: true }),
      confirmBackupFolder: ok,
      migrateBackups: ok,
      getBackupFolder: ok,
      exportFull: () => fail('Export indisponível no modo web (stub).'),
      importFull: () => fail('Import indisponível no modo web (stub).'),
      clearDatabase: () => fail('Indisponível no modo web (stub).'),
      createFullBackup: ok,
      listAllBackups: emptyList,
      getBackupStats: ok
    },

    app: {
      restart: ok
    },

    atlas: {
      analyzeTrade: () => fail(WEB_STUB_MSG),
      generateWeeklyReport: () => fail(WEB_STUB_MSG),
      chat: () => fail(WEB_STUB_MSG)
    },

    imports: {
      selectCsv: () => ok({ filePath: null }),
      parseProfitCsv: emptyList,
      bulkCreate: ok
    },

    log: () => {}
  }
}

export const supabaseAdapter = createSupabaseAdapter()
