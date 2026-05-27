/**
 * Limites e política de importação CSV Profit Pro.
 *
 * @module shared/import/profitCsvPolicy
 */

/** Máximo de trades importados por operação (parse + confirmação). */
export const PROFIT_CSV_MAX_IMPORT_ROWS = 500

/** Tamanho de cada insert no Supabase (payload / timeout). */
export const PROFIT_CSV_INSERT_BATCH_SIZE = 50

/**
 * Erro parcial na importação Profit CSV:
 *
 * 1. Validação — linhas inválidas vão para `failed`; as válidas seguem para insert.
 * 2. Insert — gravação em lotes de {@link PROFIT_CSV_INSERT_BATCH_SIZE}.
 * 3. Falha de lote — apenas aquele lote entra em `failed`; lotes seguintes ainda são tentados.
 * 4. Lotes já gravados não são revertidos (import parcial best-effort).
 * 5. Audit `data.imported` — `metadata.inserted` = total efetivamente gravado;
 *    `metadata.failed` = linhas/lotes que falharam na validação ou no insert.
 */
export const PROFIT_CSV_PARTIAL_ERROR_POLICY =
  'Importação parcial: linhas inválidas são ignoradas; falha em um lote não desfaz lotes anteriores.'

/**
 * @template T
 * @param {T[]} items
 * @param {number} size
 * @returns {T[][]}
 */
export function chunkArray(items, size = PROFIT_CSV_INSERT_BATCH_SIZE) {
  if (!Array.isArray(items) || items.length === 0 || size <= 0) return []

  const chunks = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

/**
 * @param {number} count
 */
export function formatProfitCsvImportLimitMessage(count) {
  return `O arquivo contém ${count} trades. O limite por importação é ${PROFIT_CSV_MAX_IMPORT_ROWS}. Divida o CSV em arquivos menores.`
}
