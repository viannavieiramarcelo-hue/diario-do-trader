/**
 * Anti-duplicidade de importação CSV (lógica pura).
 *
 * @module shared/import/profitCsvDuplicates
 */

/** Chave estável: mesmo ativo + entrada + quantidade. */
export function buildTradeDuplicateKey(trade) {
  return `${trade.ativo}|${trade.datetime_entrada}|${trade.qtd_contratos}`
}

/**
 * @param {Array<Object>} trades
 * @param {Set<string>} existingKeys
 * @returns {Array<Object>}
 */
export function annotateDuplicatesWithKeys(trades, existingKeys) {
  return trades.map((trade) => ({
    ...trade,
    _meta: {
      ...(trade._meta || {}),
      isDuplicate: existingKeys.has(buildTradeDuplicateKey(trade))
    }
  }))
}

/**
 * @param {Array<{ ativo: string, datetime_entrada: string, qtd_contratos: number }>} rows
 * @returns {Set<string>}
 */
export function duplicateKeysFromRows(rows) {
  const set = new Set()
  for (const row of rows) {
    set.add(buildTradeDuplicateKey(row))
  }
  return set
}
