/** Mock Jest — importService web stub. */

const ok = (data = null) => Promise.resolve({ success: true, data })

export const parseProfitCsvFromFile = jest.fn().mockResolvedValue({
  trades: [],
  skipped: [],
  accountMeta: {},
  totalDetected: 0,
  totalSkipped: 0
})

export const bulkCreateTrades = jest.fn().mockResolvedValue({ inserted: 0, failed: [], ids: [] })
export const fetchParseProfitCsv = jest.fn(ok)
export const fetchBulkCreateTrades = jest.fn(ok)

export const importService = {
  parseProfitCsvFromFile,
  bulkCreateTrades,
  fetchParseProfitCsv,
  fetchBulkCreateTrades
}
