import React, { useMemo } from 'react'
import PropTypes from 'prop-types'
import { tradePropType } from '../types/tradePropTypes'
import './TradeCard.css'
import { calculateTradeResult, formatCurrency, formatDateTime, OP_BUY } from '../utils'
import { Star } from './Icons'

const getImageUrl = (path) => {
  if (!path) return null
  if (path.startsWith('data:')) return path
  const normalized = path.replace(/\\/g, '/')
  return `local-media://${normalized}`
}

/**
 * Card compacto para exibição de trade na lista principal
 *
 * Componente otimizado com React.memo para evitar re-renders desnecessários
 * em listas grandes. Calcula resultado financeiro usando useMemo para performance.
 *
 * @component
 * @param {object} props - Propriedades do componente
 * @param {object} props.trade - Objeto contendo dados completos do trade
 *
 * @example
 * // Renderizar card de um trade:
 * <TradeCard
 *   trade={{
 *     id: 1,
 *     ativo: 'WDOZ24',
 *     setup: 'Rompimento',
 *     datetime_entrada: '2025-11-18 09:30:00',
 *     tipo_operacao: OP_BUY,
 *     preco_entrada: 131500,
 *     preco_saida: 131550,
 *     path_imagem: '/path/to/screenshot.png'
 *   }}
 * />
 *
 * @example
 * // Uso em lista (padrão do App.jsx):
 * {trades.map((trade) => (
 *   <div key={trade.id} onClick={() => openDetails(trade)}>
 *     <TradeCard trade={trade} />
 *   </div>
 * ))}
 *
 * @returns {JSX.Element} Card visual do trade
 */
function TradeCard({ trade, onToggleFavorite }) {
  const { id, ativo, setup, datetime_entrada, tipo_operacao, path_imagem, is_favorite } = trade

  // Memoizamos o cálculo para evitar recálculo em re-renders de lista
  const { pontos, liquido, isFechado } = useMemo(() => calculateTradeResult(trade), [trade])

  const imageSrc = getImageUrl(path_imagem)
  const status = isFechado ? 'FECHADO' : 'ABERTO'
  const resultadoTipo = liquido >= 0 ? 'LUCRO' : 'PREJUÍZO'
  const corValor = liquido >= 0 ? 'lucro' : 'prejuizo'

  // Formatação de pontos
  const pontosTxt = isFechado ? `${pontos >= 0 ? '+' : ''}${pontos.toFixed(2)}pts` : ''

  return (
    <div className="trade-card">
      <div className="card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={`Gráfico ${ativo}`} loading="lazy" />
        ) : (
          <span>SEM IMAGEM</span>
        )}
      </div>

      <button
        className={`btn-favorite ${is_favorite ? 'active' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          onToggleFavorite(id, !is_favorite)
        }}
        title={is_favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
      >
        <Star width={22} height={22} fill={is_favorite ? "currentColor" : "none"} />
      </button>



      <div className="card-content">
        <div className="card-row">
          <span className="card-ativo">{ativo}</span>
          <span className="card-data">{formatDateTime(datetime_entrada)}</span>
        </div>
        <div className="card-row">
          <span className="card-setup">{setup || 'Sem Setup'}</span>
          <div className="card-tags-inline">
            {isFechado && (
              <span className={`tag ${resultadoTipo === 'LUCRO' ? 'tag-lucro' : 'tag-prejuizo'}`}>
                {resultadoTipo}
              </span>
            )}
            <span className={`tag ${isFechado ? 'tag-fechado' : 'tag-aberto'}`}>{status}</span>
          </div>
        </div>
        <div className="card-row">
          <div className={`card-resultado-compacto ${isFechado ? corValor : ''}`}>
            {isFechado ? (
              <>
                {formatCurrency(liquido)}
                <span>({pontosTxt})</span>
              </>
            ) : (
              <span style={{ fontSize: '0.9rem', color: 'var(--cor-texto-secundario)' }}>
                Em andamento
              </span>
            )}
          </div>
          <div className="card-tags-inline">
            <span className={`tag ${tipo_operacao === OP_BUY ? 'tag-compra' : 'tag-venda'}`}>
              {tipo_operacao.toUpperCase()}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

// PropTypes validation
TradeCard.propTypes = {
  /**
   * Objeto trade completo contendo todos os dados da operação.
   * Campos principais: ativo, setup, datetime_entrada, tipo_operacao,
   * preco_entrada, preco_saida, path_imagem
   */
  trade: tradePropType.isRequired,
  onToggleFavorite: PropTypes.func
}

// Otimização: Só re-renderiza se as props mudarem profundamente
export default React.memo(TradeCard)
