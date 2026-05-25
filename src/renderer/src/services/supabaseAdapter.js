/**
 * Adapter Supabase (Web) — trades, settings, fiscal e pregão reais; demais stub.
 */

import { emptyList, fail, ok } from './ipcResponse.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { fiscalService } from './fiscalService.js'
import { getAllFlat, getSetting, resetSettings, setFlat } from './settingsClient.js'
import { pregaoFiscalService } from './pregaoFiscalService.js'
import {
  addTrade,
  deleteTrade,
  getDistinctSetups,
  getTrades,
  toggleFavorite,
  updateTrade
} from './tradesService.js'

const WEB_STUB_MSG = 'Recurso ainda não migrado para Supabase.'

function createSupabaseAdapter() {
  if (process.env.NODE_ENV === 'development' && isSupabaseConfigured) {
    console.info(
      '[api] Runtime web + Supabase — trades, settings, fiscal, pregaoFiscal e mídia ativos'
    )
  }

  return {
    addTrade,
    updateTrade,
    getTrades,
    getDistinctSetups,
    deleteTrade,
    toggleFavorite,
    runGarbageCollector: ok,
    getMediaStats: ok,

    backup: {
      create: ok,
      list: emptyList,
      restore: ok,
      verify: ok,
      stats: ok
    },

    pregaoFiscal: pregaoFiscalService,

    fiscal: fiscalService,

    settings: {
      get: getSetting,
      set: setFlat,
      getAll: getAllFlat,
      reset: resetSettings,
      selectBackupFolder: () => ok({ canceled: true }),
      confirmBackupFolder: ok,
      migrateBackups: ok,
      getBackupFolder: () => ok({ data: null }),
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
