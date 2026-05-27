/**
 * Preparação de trades parseados do CSV para inserção em lote.
 *
 * Linhas inválidas entram em `failed`; as válidas seguem para insert chunked
 * (ver {@link PROFIT_CSV_PARTIAL_ERROR_POLICY} em profitCsvPolicy.js).
 *
 * @module shared/import/profitCsvBulk
 */

import { validateTrade } from '../validation/tradeValidator.js'

export function stripImportMeta(trade) {
  const { _meta, ...rest } = trade
  return rest
}

/**
 * Valida trades importados; inválidos vão para `failed` (import parcial).
 *
 * @returns {{ prepared: Array<{ sanitized: object, lineNumber: number|null }>, failed: Array<object> }}
 */
export function prepareProfitCsvTradesForInsert(trades) {
  if (!Array.isArray(trades) || trades.length === 0) {
    return { prepared: [], failed: [] }
  }

  const prepared = []
  const failed = []

  for (const raw of trades) {
    const trade = stripImportMeta(raw)
    const validation = validateTrade(trade)

    if (!validation.valid) {
      failed.push({
        lineNumber: raw._meta?.lineNumber ?? null,
        errors: validation.errors,
        trade
      })
    } else {
      prepared.push({
        sanitized: validation.sanitized,
        lineNumber: raw._meta?.lineNumber ?? null
      })
    }
  }

  return { prepared, failed }
}
