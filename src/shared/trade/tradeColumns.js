/**
 * Colunas Supabase para lista vs detalhe de trades.
 * Lista omite campos TEXT/JSON pesados carregados sob demanda no modal.
 */

/** Campos exclusivos do detalhe (ATLAS / narrativa bruta). */
export const TRADE_DETAIL_EXTRA_FIELDS = Object.freeze(['narrativa_bruta', 'atlas_analysis'])

const TRADE_BASE_FIELDS = Object.freeze([
  'id',
  'categoria',
  'ativo',
  'tipo_ativo',
  'setup',
  'tipo_operacao',
  'tipo_ordem',
  'tempo_grafico',
  'preco_entrada',
  'preco_saida',
  'preco_stop',
  'preco_alvo',
  'qtd_contratos',
  'valor_tick',
  'custo_operacional',
  'irrf_descontado',
  'datetime_entrada',
  'datetime_saida',
  'path_imagem',
  'contexto',
  'execucao',
  'aprendizado',
  'seguiu_plano',
  'estado_emocional',
  'nota_execucao',
  'contexto_mercado',
  'modelo_al_brooks',
  'mfe',
  'mae',
  'risco_planejado_brl',
  'risco_pts_ate_stop',
  'is_favorite',
  'created_at',
  'updated_at'
])

export const TRADE_LIST_SELECT = TRADE_BASE_FIELDS.join(', ')

export const TRADE_DETAIL_SELECT = [...TRADE_BASE_FIELDS, ...TRADE_DETAIL_EXTRA_FIELDS].join(', ')

/** @param {Record<string, unknown> | null | undefined} trade */
export function isTradeDetailLoaded(trade) {
  return Boolean(trade?._detailLoaded)
}

/** @param {Record<string, unknown>} trade */
export function markTradeDetailLoaded(trade) {
  return { ...trade, _detailLoaded: true }
}
