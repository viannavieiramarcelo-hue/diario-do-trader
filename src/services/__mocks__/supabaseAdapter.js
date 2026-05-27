/**
 * Mock Jest — adapter Supabase composto pelos mocks de services/*.
 * Espelha a forma de supabaseAdapter.js (web-only).
 */

import { atlasClient } from './atlasClient.js'
import { exportWebBackupJson } from './backupService.js'
import { importClient } from './importClient.js'
import { getAllFlat, getSetting, setFlat } from './settingsClient.js'
import {
  addTrade,
  deleteTrade,
  getDistinctSetups,
  getTrades,
  toggleFavorite,
  updateTrade
} from './tradesClient.js'

export const supabaseAdapter = {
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
    exportFull: exportWebBackupJson
  },
  atlas: atlasClient,
  imports: importClient,
  log: jest.fn()
}
