/**
 * Definições PropTypes compartilhadas para o objeto Trade
 *
 * Este arquivo centraliza as validações de tipos para evitar duplicação
 * e garantir consistência entre componentes que manipulam trades.
 *
 * @example
 * // Uso em um componente:
 * import { tradePropType } from '../types/tradePropTypes'
 *
 * MyComponent.propTypes = {
 *   trade: tradePropType.isRequired
 * }
 */

import PropTypes from 'prop-types'

/**
 * PropType completa para um objeto Trade
 * Representa uma operação registrada no diário do trader
 *
 * @example
 * const trade = {
 *   id: 1,
 *   ativo: 'WDOZ24',
 *   categoria: 'futuros',
 *   tipo_ativo: 'índice',
 *   tipo_operacao: 'compra',
 *   preco_entrada: 131500,
 *   preco_saida: 131550,
 *   qtd_contratos: 2,
 *   valor_tick: 0.25,
 *   custo_operacional: 2.50,
 *   datetime_entrada: '2025-11-18 09:30:00',
 *   datetime_saida: '2025-11-18 10:15:00',
 *   setup: 'rompimento',
 *   direcao: 'long',
 *   path_imagem: 'C:/Users/trader/screenshots/trade1.png'
 * }
 */
export const tradePropType = PropTypes.shape({
  id: PropTypes.number,
  categoria: PropTypes.string,
  ativo: PropTypes.string,
  tipo_ativo: PropTypes.string,
  setup: PropTypes.string,
  direcao: PropTypes.string,
  tipo_operacao: PropTypes.string,
  preco_entrada: PropTypes.number,
  preco_saida: PropTypes.number,
  preco_stop: PropTypes.number,
  preco_alvo: PropTypes.number,
  risco_planejado_brl: PropTypes.number,
  risco_pts_ate_stop: PropTypes.number,
  qtd_contratos: PropTypes.number,
  valor_tick: PropTypes.number,
  custo_operacional: PropTypes.number,
  irrf_descontado: PropTypes.number,
  datetime_entrada: PropTypes.string,
  datetime_saida: PropTypes.string,
  path_imagem: PropTypes.string,
  path_video: PropTypes.string,
  observacoes: PropTypes.string,
  contexto: PropTypes.string,
  execucao: PropTypes.string,
  aprendizado: PropTypes.string,
  tipo_ordem: PropTypes.string,
  tempo_grafico: PropTypes.string
})

/**
 * PropType para callbacks que recebem um trade como argumento
 *
 * @example
 * MyComponent.propTypes = {
 *   onTradeClick: tradeCallbackPropType
 * }
 */
export const tradeCallbackPropType = PropTypes.func

/**
 * PropType para callbacks que recebem um ID de trade
 *
 * @example
 * MyComponent.propTypes = {
 *   onDelete: tradeIdCallbackPropType
 * }
 */
export const tradeIdCallbackPropType = PropTypes.func
