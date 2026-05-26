/**
 * Facade de trades via Supabase.
 */

import {
  addTrade,
  deleteTrade,
  getDistinctSetups,
  getTrades,
  toggleFavorite,
  tradesService,
  updateTrade
} from './tradesService.js'

export const tradesClient = tradesService

export { getTrades, addTrade, updateTrade, deleteTrade, toggleFavorite, getDistinctSetups }
