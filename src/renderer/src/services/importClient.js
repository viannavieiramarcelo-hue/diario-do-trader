/**
 * Facade de importação CSV — Electron (IPC) ou Supabase (web).
 */

import { electronAdapter } from './electronAdapter.js'
import { isWebRuntime } from './runtime.js'
import { fetchBulkCreateTrades, fetchParseProfitCsv } from './importService.js'

function resolveImportApi() {
  if (isWebRuntime()) {
    return {
      selectCsv: async () => ({ success: true, data: { useFileInput: true } }),
      parseProfitCsv: (file) => fetchParseProfitCsv(file),
      bulkCreate: (trades) => fetchBulkCreateTrades(trades)
    }
  }

  return {
    selectCsv: (...args) => electronAdapter.imports.selectCsv(...args),
    parseProfitCsv: (...args) => electronAdapter.imports.parseProfitCsv(...args),
    bulkCreate: (...args) => electronAdapter.imports.bulkCreate(...args)
  }
}

export const importClient = resolveImportApi()
