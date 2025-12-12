import React, { useMemo, useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { tradePropType } from '../types/tradePropTypes'
import './TradeCard.css'
import { calculateTradeResult, formatCurrency, formatDateTime, OP_BUY } from '../utils'
import { Star } from './Icons'

/**
 * Card compacto para exibição de trade na lista principal
 *
 * Componente otimizado com React.memo para evitar re-renders desnecessários
 * em listas grandes. Usa lazy loading para carregar imagens somente quando
 * o card entra no viewport, evitando OOM com muitos trades.
 *
 * @component
 * @param {object} props - Propriedades do componente
 * @param {object} props.trade - Objeto contendo dados completos do trade
 * @param {function} props.onToggleFavorite - Callback para toggle de favorito
 *
 * @returns {JSX.Element} Card visual do trade
 */
function TradeCard({ trade, onToggleFavorite }) {
  const { id, ativo, setup, datetime_entrada, tipo_operacao, has_image, is_favorite } = trade

  // Estado para a imagem carregada sob demanda
  const [imageSrc, setImageSrc] = useState(null)
  const [imageLoading, setImageLoading] = useState(false)
  const cardRef = useRef(null)

  // Memoizamos o cálculo para evitar recálculo em re-renders de lista
  const { pontos, liquido, isFechado } = useMemo(() => calculateTradeResult(trade), [trade])

  const status = isFechado ? 'FECHADO' : 'ABERTO'
  const resultadoTipo = liquido >= 0 ? 'LUCRO' : 'PREJUÍZO'
  const corValor = liquido >= 0 ? 'lucro' : 'prejuizo'

  // Formatação de pontos
  const pontosTxt = isFechado ? `${pontos >= 0 ? '+' : ''}${pontos.toFixed(2)}pts` : ''

  // Lazy load image when card enters viewport
  useEffect(() => {
    if (!has_image || imageSrc || imageLoading) return

    const observer = new IntersectionObserver(
      async (entries) => {
        const [entry] = entries
        if (entry.isIntersecting) {
          observer.disconnect()
          setImageLoading(true)
          try {
            const result = await window.api.getTradeMedia(id, 'image')
            if (result.success && result.data) {
              setImageSrc(result.data)
            }
          } catch (error) {
            console.error('Erro ao carregar imagem:', error)
          } finally {
            setImageLoading(false)
          }
        }
      },
      { rootMargin: '100px' } // Pre-load 100px before entering viewport
    )

    if (cardRef.current) {
      observer.observe(cardRef.current)
    }

    return () => observer.disconnect()
  }, [id, has_image, imageSrc, imageLoading])

  return (
    <div className="trade-card" ref={cardRef}>
      <div className="card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={`Gráfico ${ativo}`} loading="lazy" />
        ) : has_image ? (
          <span className="loading-placeholder">
            {imageLoading ? 'Carregando...' : ''}
          </span>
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
   * has_image, has_video (flags indicando presença de mídia)
   */
  trade: tradePropType.isRequired,
  onToggleFavorite: PropTypes.func
}

// Otimização: Só re-renderiza se as props mudarem profundamente
export default React.memo(TradeCard)
