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

/** Quantas revisões anteriores entram na memória do prompt do ATLAS. */
export const ATLAS_REPORT_MEMORY_LIMIT = 8

const MEMORY_TEXT_MAX = 280

function truncateMemoryText(value, max = MEMORY_TEXT_MAX) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, max - 1).trimEnd()}…`
}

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

/**
 * Compacta o histórico para a memória do ATLAS (tokens limitados).
 * Mais recente primeiro.
 * @param {unknown} history
 * @param {number} [limit]
 * @returns {Array<object>}
 */
export function summarizeReportsForAtlasMemory(history, limit = ATLAS_REPORT_MEMORY_LIMIT) {
  const max = Math.max(1, Number.isFinite(limit) ? limit : ATLAS_REPORT_MEMORY_LIMIT)
  return normalizeReportHistory(history)
    .slice(0, max)
    .map((entry) => {
      const report = entry.report || {}
      return {
        generated_at: entry.generated_at,
        window_label: entry.window_label ?? null,
        total_trades: entry.total_trades ?? null,
        rating: Number.isFinite(report.rating) ? report.rating : null,
        title: typeof report.title === 'string' ? report.title : null,
        executive_summary: truncateMemoryText(report.executive_summary),
        strengths: Array.isArray(report.strengths) ? report.strengths.slice(0, 3) : [],
        weaknesses: Array.isArray(report.weaknesses) ? report.weaknesses.slice(0, 3) : [],
        action_plan: Array.isArray(report.action_plan) ? report.action_plan.slice(0, 3) : [],
        psychological_feedback: truncateMemoryText(report.psychological_feedback)
      }
    })
}
