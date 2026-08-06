/**
 * Mock Jest — adapter Supabase composto pelos mocks de services/*.
 * Espelha a forma de supabaseAdapter.js (web-only).
 */

import { atlasClient } from './atlasClient.js'
import { importClient } from './importClient.js'
import { getAllFlat, getSetting, setFlat } from './settingsClient.js'
import {
  addTrade,
  deleteTrade,
  getDistinctSetups,
  getTrades,
  patchTradeQualitative,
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
  patchTradeQualitative,
  settings: {
    get: getSetting,
    set: setFlat,
    getAll: getAllFlat
  },
  atlas: atlasClient,
  imports: importClient,
  log: jest.fn()
}
