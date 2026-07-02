/**
 * Histórico de revisões ATLAS — lógica pura (sem I/O).
 *
 * As revisões geradas são persistidas em `user_preferences` (KV JSONB) sob a
 * chave `atlas_report_history`, como um array ordenado da mais recente para a
 * mais antiga, limitado a ATLAS_REPORT_HISTORY_LIMIT entradas.
 */

export const ATLAS_REPORT_HISTORY_KEY = 'atlas_report_history'

/** Máximo de revisões guardadas por usuário (evita crescer sem limite no KV). */
export const ATLAS_REPORT_HISTORY_LIMIT = 20

function isValidEntry(entry) {
  return Boolean(
    entry &&
    typeof entry === 'object' &&
    typeof entry.id === 'string' &&
    entry.id.length > 0 &&
    typeof entry.generated_at === 'string' &&
    entry.report &&
    typeof entry.report === 'object'
  )
}

/**
 * Sanitiza o valor bruto vindo do KV (pode ser null, corrompido ou legado).
 * @param {unknown} value
 * @returns {Array<object>}
 */
export function normalizeReportHistory(value) {
  if (!Array.isArray(value)) return []
  return value.filter(isValidEntry)
}

function generateEntryId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `atlas-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Cria uma entrada de histórico a partir de um relatório gerado.
 * @param {object} report - Relatório retornado pela edge function atlas-report
 * @param {{ totalTrades?: number, windowLabel?: string }} [meta]
 */
export function createReportEntry(report, meta = {}) {
  return {
    id: generateEntryId(),
    generated_at: new Date().toISOString(),
    total_trades: Number.isFinite(meta.totalTrades) ? meta.totalTrades : null,
    window_label: typeof meta.windowLabel === 'string' && meta.windowLabel ? meta.windowLabel : null,
    report
  }
}

/**
 * Insere a entrada no topo do histórico, respeitando o limite.
 * @param {unknown} history
 * @param {object} entry
 * @param {number} [limit]
 */
export function prependReportEntry(history, entry, limit = ATLAS_REPORT_HISTORY_LIMIT) {
  if (!isValidEntry(entry)) return normalizeReportHistory(history)
  return [entry, ...normalizeReportHistory(history)].slice(0, Math.max(1, limit))
}

/**
 * Remove uma entrada pelo id.
 * @param {unknown} history
 * @param {string} id
 */
export function removeReportEntry(history, id) {
  return normalizeReportHistory(history).filter((entry) => entry.id !== id)
}
