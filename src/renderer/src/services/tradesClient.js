/**
 * Facade de trades — Electron (IPC) ou Supabase (web).
 * Ponto único para TradesProvider e demais consumidores de CRUD.
 */

import { electronAdapter } from './electronAdapter.js'
import { isWebRuntime } from './runtime.js'
import { tradesService } from './tradesService.js'

function resolveTradesApi() {
  if (isWebRuntime()) {
    return tradesService
  }

  return {
    getTrades: () => electronAdapter.getTrades(),
    addTrade: (tradeData) => electronAdapter.addTrade(tradeData),
    updateTrade: (tradeData) => electronAdapter.updateTrade(tradeData),
    deleteTrade: (tradeId) => electronAdapter.deleteTrade(tradeId),
    toggleFavorite: (id, isFavorite) => electronAdapter.toggleFavorite(id, isFavorite),
    getDistinctSetups: () => electronAdapter.getDistinctSetups()
  }
}

export const tradesClient = resolveTradesApi()

export const getTrades = (...args) => tradesClient.getTrades(...args)
export const addTrade = (...args) => tradesClient.addTrade(...args)
export const updateTrade = (...args) => tradesClient.updateTrade(...args)
export const deleteTrade = (...args) => tradesClient.deleteTrade(...args)
export const toggleFavorite = (...args) => tradesClient.toggleFavorite(...args)
export const getDistinctSetups = (...args) => tradesClient.getDistinctSetups(...args)
