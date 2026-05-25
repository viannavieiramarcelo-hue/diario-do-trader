/**
 * Adapter Supabase (Web) — trades, settings, fiscal, pregão, mídia, import e ATLAS.
 */

import { exportWebBackupJson } from './backupService.js'
import { emptyList, fail, ok } from './ipcResponse.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { atlasClient } from './atlasClient.js'
import { fiscalService } from './fiscalService.js'
import { getAllFlat, getSetting, resetSettings, setFlat } from './settingsClient.js'
import { importClient } from './importClient.js'
import { pregaoFiscalService } from './pregaoFiscalService.js'
import {
  addTrade,
  deleteTrade,
  getDistinctSetups,
  getTrades,
  toggleFavorite,
  updateTrade
} from './tradesService.js'

function createSupabaseAdapter() {
  if (process.env.NODE_ENV === 'development' && isSupabaseConfigured) {
    console.info(
      '[api] Runtime web + Supabase — trades, settings, fiscal, pregaoFiscal, mídia, import e ATLAS ativos'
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
      exportFull: () => exportWebBackupJson(),
      importFull: () => fail('Import indisponível no modo web (stub).'),
      clearDatabase: () => fail('Indisponível no modo web (stub).'),
      createFullBackup: ok,
      listAllBackups: emptyList,
      getBackupStats: ok
    },

    app: {
      restart: ok
    },

    atlas: atlasClient,

    imports: importClient,

    log: () => {}
  }
}

export const supabaseAdapter = createSupabaseAdapter()
