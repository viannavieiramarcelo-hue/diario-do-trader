/**
 * Facade de trades via Supabase.
 */

import {
  addTrade,
  deleteTrade,
  getDistinctSetups,
  getTradeById,
  getTrades,
  getTradesForBackup,
  toggleFavorite,
  tradesService,
  updateTrade
} from './tradesService.js'

export const tradesClient = tradesService

export {
  getTrades,
  getTradeById,
  getTradesForBackup,
  addTrade,
  updateTrade,
  deleteTrade,
  toggleFavorite,
  getDistinctSetups
}
