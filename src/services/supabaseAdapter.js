/**
 * Adapter Supabase — trades, settings, mídia, import e ATLAS.
 */

import { exportWebBackupJson } from './backupService.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { atlasClient } from './atlasClient.js'
import { getAllFlat, getSetting, setFlat } from './settingsClient.js'
import { importClient } from './importClient.js'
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
    console.info('[api] Supabase — trades, settings, mídia, import e ATLAS')
  }

  return {
    addTrade,
    updateTrade,
    getTrades,
    getDistinctSetups,
    deleteTrade,
    toggleFavorite,

    settings: {
      get: getSetting,
      set: setFlat,
      getAll: getAllFlat,
      exportFull: () => exportWebBackupJson()
    },

    atlas: atlasClient,
    imports: importClient
  }
}

export const supabaseAdapter = createSupabaseAdapter()
