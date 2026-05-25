/**
 * Preparação de trades parseados do CSV para inserção em lote.
 *
 * @module shared/import/profitCsvBulk
 */

import { validateTrade } from '../validation/tradeValidator.js'

export function stripImportMeta(trade) {
  // eslint-disable-next-line no-unused-vars
  const { _meta, ...rest } = trade
  return rest
}

/**
 * Valida trades importados; falha o lote inteiro se algum registro for inválido
 * (mesmo comportamento do Electron).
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
