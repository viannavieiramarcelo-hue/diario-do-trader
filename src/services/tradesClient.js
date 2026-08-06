/**
 * Facade de trades via Supabase.
 */

import {
  addTrade,
  deleteTrade,
  deleteTrades,
  getDistinctSetups,
  getTradeById,
  getTrades,
  patchTradeQualitative,
  toggleFavorite,
  tradesService,
  updateTrade
} from './tradesService.js'

export const tradesClient = tradesService

export {
  getTrades,
  getTradeById,
  addTrade,
  updateTrade,
  deleteTrade,
  deleteTrades,
  toggleFavorite,
  patchTradeQualitative,
  getDistinctSetups
}
