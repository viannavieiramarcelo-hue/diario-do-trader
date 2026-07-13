/**
 * Monta o payload estruturado para revisão ATLAS de um trade já registrado.
 * Persistência em `trades.atlas_analysis`: JSON versionado (v1) ou texto legado.
 */

export const TRADE_ATLAS_REVIEW_STORAGE_VERSION = 1

function trimText(value) {
  if (value == null) return null
  const text = String(value).trim()
  return text.length > 0 ? text : null
}

function roundNullable(value, digits = 2) {
  if (value == null || Number.isNaN(Number(value))) return null
  const n = Number(value)
  const factor = 10 ** digits
  return Math.round(n * factor) / factor
}

function normalizeProcessNote(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return null
  return Math.max(1, Math.min(10, Math.round(n)))
}

/**
 * Serializa a revisão completa para `atlas_analysis` (reabrir + PDF).
 * @param {object} review
 * @param {{ savedAt?: string }} [opts]
 * @returns {string|null}
 */
export function serializeTradeAtlasReview(review, opts = {}) {
  if (!review || typeof review !== 'object') return null
  const mentor = trimText(review.mentor_feedback)
  if (!mentor) return null

  return JSON.stringify({
    v: TRADE_ATLAS_REVIEW_STORAGE_VERSION,
    mentor_feedback: mentor,
    coerencia: trimText(review.coerencia) || '',
    regra_acionavel: trimText(review.regra_acionavel) || '',
    processo_nota: normalizeProcessNote(review.processo_nota),
    saved_at: opts.savedAt || new Date().toISOString()
  })
}

/**
 * Lê `atlas_analysis` (JSON v1 ou texto legado do mentor).
 * @param {unknown} raw
 * @returns {{
 *   mentor_feedback: string,
 *   coerencia: string,
 *   regra_acionavel: string,
 *   processo_nota: number|null,
 *   saved_at: string|null,
 *   isLegacy: boolean
 * }|null}
 */
export function parseTradeAtlasReview(raw) {
  const trimmed = trimText(raw)
  if (!trimmed) return null

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed && typeof parsed === 'object') {
        const mentor = trimText(parsed.mentor_feedback)
        if (mentor) {
          return {
            mentor_feedback: mentor,
            coerencia: trimText(parsed.coerencia) || '',
            regra_acionavel: trimText(parsed.regra_acionavel) || '',
            processo_nota: normalizeProcessNote(parsed.processo_nota),
            saved_at: trimText(parsed.saved_at),
            isLegacy: false
          }
        }
      }
    } catch {
      // Texto que começa com "{" mas não é JSON válido — trata como legado.
    }
  }

  return {
    mentor_feedback: trimmed,
    coerencia: '',
    regra_acionavel: '',
    processo_nota: null,
    saved_at: null,
    isLegacy: true
  }
}

/** Texto do mentor para prompts / prévia (ignora envelope JSON). */
export function getAtlasAnalysisPlainText(raw) {
  return parseTradeAtlasReview(raw)?.mentor_feedback ?? null
}

/**
 * @param {object} trade
 * @param {object} [metrics] - métricas do TradeDetailModal (liquido, rMultiple, etc.)
 */
export function buildTradeReviewPayload(trade, metrics = {}) {
  if (!trade || typeof trade !== 'object') return null

  return {
    ativo: trimText(trade.ativo),
    direcao: trimText(trade.tipo_operacao),
    setup: trimText(trade.setup),
    modelo_al_brooks: trimText(trade.modelo_al_brooks),
    contexto_mercado: trimText(trade.contexto_mercado),
    estado_emocional: trimText(trade.estado_emocional),
    seguiu_plano:
      trade.seguiu_plano === 1 || trade.seguiu_plano === true
        ? true
        : trade.seguiu_plano === 0 || trade.seguiu_plano === false
          ? false
          : null,
    contexto: trimText(trade.contexto),
    execucao: trimText(trade.execucao),
    aprendizado: trimText(trade.aprendizado),
    atlas_analysis_anterior: getAtlasAnalysisPlainText(trade.atlas_analysis),
    narrativa_bruta: trimText(trade.narrativa_bruta),
    metricas: {
      liquido_brl: roundNullable(metrics.liquido),
      pontos: roundNullable(metrics.pontos),
      r_multiple: roundNullable(metrics.rMultiple),
      eficiencia_pct: roundNullable(metrics.efficiency),
      risco_retorno: trimText(metrics.riskReward),
      duracao: trimText(metrics.duration),
      trade_fechado: Boolean(metrics.isFechado)
    }
  }
}

export function tradeHasReviewableContent(trade) {
  if (!trade) return false
  return Boolean(
    trimText(trade.contexto) ||
      trimText(trade.execucao) ||
      trimText(trade.aprendizado) ||
      trimText(trade.narrativa_bruta) ||
      trimText(trade.setup) ||
      trimText(trade.atlas_analysis)
  )
}
