/**
 * Helpers do fluxo TradeModal (wizard ATLAS + confirmação)
 * e estados de UI para trades só quantitativos (ex.: import CSV).
 */

export const TRADE_MODAL_STAGE_NARRATIVE = 'narrative'
export const TRADE_MODAL_STAGE_CONFIRM = 'confirm'

/**
 * Converte null/undefined em string vazia para campos controlados do formulário.
 * @param {unknown} value
 * @returns {string}
 */
export function nullToEmpty(value) {
  return value == null ? '' : String(value)
}

/**
 * Indica se o trade já possui conteúdo qualitativo (textos do diário, setup, etc.).
 */
export function hasQualitativeContent(trade) {
  if (!trade) return false
  const fields = [
    trade.contexto,
    trade.execucao,
    trade.aprendizado,
    trade.setup,
    trade.contexto_mercado,
    trade.estado_emocional,
    trade.modelo_al_brooks,
    trade.atlas_analysis,
    trade.narrativa_bruta
  ]
  return fields.some((value) => value !== null && value !== undefined && value !== '')
}

/**
 * Trade sem mídia e sem diário/qualitativos — layout compacto / métricas-first.
 * @param {object} trade
 * @returns {boolean}
 */
export function isMetricsOnlyTrade(trade) {
  if (!trade) return false
  return !trade.has_image && !hasQualitativeContent(trade)
}

export function formatDraftSavedAt(iso) {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return ''
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
}
