/** Mock Jest — CRUD de trades sem Supabase. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const getTrades = jest.fn(emptyList)
export const getTradeById = jest.fn(ok)
export const addTrade = jest.fn(ok)
export const updateTrade = jest.fn(ok)
export const deleteTrade = jest.fn(ok)
export const deleteTrades = jest.fn(ok)
export const toggleFavorite = jest.fn(ok)
export const patchTradeQualitative = jest.fn(ok)
export const getDistinctSetups = jest.fn(emptyList)

export const tradesService = {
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

export const tradesClient = tradesService
