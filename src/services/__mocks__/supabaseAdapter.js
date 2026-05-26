/**
 * Mock Jest — adapter Supabase composto pelos mocks de services/*.
 * Espelha a forma de supabaseAdapter.js (web-only).
 */

import { atlasClient } from './atlasClient.js'
import { exportWebBackupJson } from './backupService.js'
import { fiscalService } from './fiscalClient.js'
import { importClient } from './importClient.js'
import { pregaoFiscalService } from './pregaoFiscalClient.js'
import { getAllFlat, getSetting, resetSettings, setFlat } from './settingsClient.js'
import {
  addTrade,
  deleteTrade,
  getDistinctSetups,
  getTrades,
  toggleFavorite,
  updateTrade
} from './tradesClient.js'

const ok = (data = null) => Promise.resolve({ success: true, data })

export const supabaseAdapter = {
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
    exportFull: exportWebBackupJson
  },
  atlas: atlasClient,
  imports: importClient,
  log: jest.fn()
}
