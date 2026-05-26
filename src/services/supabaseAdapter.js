/**
 * Adapter Supabase — trades, settings, fiscal, pregão, mídia, import e ATLAS.
 */

import { exportWebBackupJson } from './backupService.js'
import { ok } from './ipcResponse.js'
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
  if (import.meta.env.DEV && isSupabaseConfigured) {
    console.info('[api] Supabase — trades, settings, fiscal, pregaoFiscal, mídia, import e ATLAS')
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

    pregaoFiscal: pregaoFiscalService,
    fiscal: fiscalService,

    settings: {
      get: getSetting,
      set: setFlat,
      getAll: getAllFlat,
      reset: resetSettings,
      exportFull: () => exportWebBackupJson()
    },

    atlas: atlasClient,
    imports: importClient,
    log: () => {}
  }
}

export const supabaseAdapter = createSupabaseAdapter()
