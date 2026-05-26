/**
 * Facade de importação CSV Profit Pro (web).
 */

import { fetchBulkCreateTrades, fetchParseProfitCsv } from './importService.js'

export const importClient = {
  selectCsv: async () => ({ success: true, data: { useFileInput: true } }),
  parseProfitCsv: (file) => fetchParseProfitCsv(file),
  bulkCreate: (trades) => fetchBulkCreateTrades(trades)
}
