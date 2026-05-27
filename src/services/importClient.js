/**
 * Facade de importação CSV Profit Pro (web).
 */

import { fetchBulkCreateTrades, fetchParseProfitCsv } from './importService.js'

export const importClient = {
  parseProfitCsv: (file) => fetchParseProfitCsv(file),
  bulkCreate: (trades) => fetchBulkCreateTrades(trades)
}
