/**
 * Helpers do fluxo TradeModal (wizard ATLAS + confirmação).
 */

export const TRADE_MODAL_STAGE_NARRATIVE = 'narrative'
export const TRADE_MODAL_STAGE_CONFIRM = 'confirm'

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
    trade.nota_execucao,
    trade.modelo_al_brooks,
    trade.atlas_analysis,
    trade.narrativa_bruta
  ]
  return fields.some((value) => value !== null && value !== undefined && value !== '')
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
