/**
 * Monta o payload estruturado para revisão ATLAS de um trade já registrado.
 */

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
    atlas_analysis_anterior: trimText(trade.atlas_analysis),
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
