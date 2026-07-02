import React, { useMemo, useCallback } from 'react'
import PropTypes from 'prop-types'
import { tradePropType } from '../types/tradePropTypes'
import './TradeCard.css'
import { calculateTradeResult, formatCurrency, formatDateTime, OP_BUY } from '../utils'
import { useLazyTradeImage } from '../hooks/useLazyTradeImage'
import { Check, Star } from 'lucide-react'

/**
 * Card compacto para exibição de trade na lista principal.
 *
 * Acessibilidade:
 *  - O card é um `<article role="button" tabIndex={0}>` — ativa-se via mouse,
 *    Enter ou Space. O botão de favoritar dentro do card usa `stopPropagation`
 *    para que não dispare a abertura dos detalhes.
 *  - `aria-label` resume o trade em uma frase legível por leitor de tela
 *    (ativo, direção, data, setup, resultado).
 *
 * Performance:
 *  - `React.memo` evita re-renders desnecessários em listas grandes.
 *  - `IntersectionObserver` carrega a imagem somente quando o card entra
 *    no viewport, evitando OOM com históricos longos.
 *
 * @component
 * @param {object} props
 * @param {object} props.trade - Dados completos do trade
 * @param {function} props.onOpen - Callback para abrir os detalhes do trade
 * @param {function} [props.onToggleFavorite] - Callback para alternar favorito
 */
function TradeCard({
  trade,
  onOpen,
  onToggleFavorite,
  selectionMode = false,
  isSelected = false,
  onToggleSelect
}) {
  const {
    id,
    ativo,
    setup,
    datetime_entrada,
    tipo_operacao,
    has_image,
    is_favorite,
    tempo_grafico,
    contexto_mercado
  } = trade

  const { containerRef, imageSrc, isLoading, hasError, handleImageError } = useLazyTradeImage(trade)

  // Memoizamos o cálculo para evitar recálculo em re-renders de lista
  const { pontos, liquidoFiscal, isFechado } = useMemo(() => calculateTradeResult(trade), [trade])

  const corValor = liquidoFiscal >= 0 ? 'lucro' : 'prejuizo'

  /**
   * Sinal de resultado usado como hook do CSS para a faixa lateral.
   * - gain  : trade fechado em lucro
   * - loss  : trade fechado em prejuízo
   * - open  : trade ainda em curso (risco vivo)
   */
  const resultSignal = !isFechado ? 'open' : liquidoFiscal >= 0 ? 'gain' : 'loss'

  // Formatação de pontos
  const pontosTxt = isFechado ? `${pontos >= 0 ? '+' : ''}${pontos.toFixed(2)}pts` : ''

  const handleActivate = useCallback(() => {
    if (selectionMode) {
      if (typeof onToggleSelect === 'function') onToggleSelect(id)
      return
    }
    if (typeof onOpen === 'function') onOpen(trade)
  }, [selectionMode, onToggleSelect, id, onOpen, trade])

  const handleKeyDown = useCallback(
    (event) => {
      if (event.defaultPrevented) return
      // Ignora Enter/Space disparados a partir de filhos interativos (ex.: botão de favoritar).
      if (event.target !== event.currentTarget) return
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault()
        handleActivate()
      }
    },
    [handleActivate]
  )

  const ariaLabel = useMemo(() => {
    const direcao = tipo_operacao ? tipo_operacao.toLowerCase() : 'direção não informada'
    const setupTxt = setup ? `setup ${setup}` : 'sem setup definido'
    const dataTxt = datetime_entrada ? formatDateTime(datetime_entrada) : 'sem data'
    const resultadoTxt = isFechado
      ? `resultado ${liquidoFiscal >= 0 ? 'positivo' : 'negativo'} ${formatCurrency(liquidoFiscal)}`
      : 'trade em aberto'
    const ativoTxt = `${ativo || 'ativo desconhecido'}${tempo_grafico ? ` ${tempo_grafico}` : ''}`
    const acao = selectionMode
      ? `Pressione Enter para ${isSelected ? 'desmarcar' : 'selecionar'}.`
      : 'Pressione Enter para abrir.'
    return `Trade ${ativoTxt}, ${direcao}, ${dataTxt}, ${setupTxt}, ${resultadoTxt}. ${acao}`
  }, [
    ativo,
    tempo_grafico,
    tipo_operacao,
    datetime_entrada,
    setup,
    isFechado,
    liquidoFiscal,
    selectionMode,
    isSelected
  ])

  return (
    <article
      className={`trade-card ${selectionMode ? 'is-selectable' : ''} ${isSelected ? 'is-selected' : ''}`}
      data-result={resultSignal}
      ref={containerRef}
      role={selectionMode ? 'checkbox' : 'button'}
      aria-checked={selectionMode ? isSelected : undefined}
      tabIndex={0}
      aria-label={ariaLabel}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
    >
      {selectionMode && (
        <span
          className={`trade-card__select-indicator ${isSelected ? 'is-checked' : ''}`}
          aria-hidden="true"
        >
          {isSelected && <Check size={14} strokeWidth={3} />}
        </span>
      )}
      <div className="card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={`Gráfico ${ativo}`} loading="lazy" onError={handleImageError} />
        ) : has_image ? (
          <span className="loading-placeholder">
            {isLoading ? 'Carregando...' : hasError ? 'Erro ao carregar' : ''}
          </span>
        ) : (
          <span className="card-media-placeholder">Sem imagem do gráfico</span>
        )}
      </div>

      {!selectionMode && (
      <button
        type="button"
        className={`btn-favorite ${is_favorite ? 'active' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          if (typeof onToggleFavorite === 'function') {
            onToggleFavorite(id, !is_favorite)
          }
        }}
        onKeyDown={(e) => {
          // Impede que Enter/Space no botão de favoritar abram os detalhes
          if (e.key === 'Enter' || e.key === ' ') {
            e.stopPropagation()
          }
        }}
        aria-pressed={Boolean(is_favorite)}
        aria-label={is_favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
        title={is_favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
      >
        <Star width={22} height={22} fill={is_favorite ? 'currentColor' : 'none'} />
      </button>
      )}

      <div className="card-content">
        <div className="card-block card-block--identity">
          <div className="card-identity-row">
            <span className="card-ativo">
              {ativo}
              {tempo_grafico && <span className="card-timeframe">• {tempo_grafico}</span>}
            </span>
            {tipo_operacao && (
              <span
                className={`card-direcao-badge ${
                  tipo_operacao === OP_BUY
                    ? 'card-direcao-badge--compra'
                    : 'card-direcao-badge--venda'
                }`}
                aria-hidden="true"
              >
                {tipo_operacao.toUpperCase()}
              </span>
            )}
          </div>
          <span className="card-data">{formatDateTime(datetime_entrada)}</span>
        </div>

        <div className="card-footer">
          <div className="card-footer-setup">
            <span className="card-setup">{setup || 'Sem Setup'}</span>
            {contexto_mercado ? <span className="card-contexto">{contexto_mercado}</span> : null}
          </div>

          <div className="card-row card-row--resultado">
            <div className={`card-resultado-compacto ${isFechado ? corValor : ''}`}>
              {isFechado ? (
                <>
                  <span className="card-resultado__moeda">{formatCurrency(liquidoFiscal)}</span>
                  <span className="card-resultado__pontos">({pontosTxt})</span>
                </>
              ) : (
                <span className="card-resultado-em-andamento">
                  Em andamento — resultado após fechar
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

// PropTypes validation
TradeCard.propTypes = {
  /**
   * Objeto trade completo contendo todos os dados da operação.
   * Campos principais: ativo, setup, datetime_entrada, tipo_operacao,
   * has_image (flag indicando presença de imagem)
   */
  trade: tradePropType.isRequired,
  /**
   * Callback disparado ao ativar o card (clique do mouse, Enter ou Space).
   * Recebe o objeto `trade` como argumento.
   */
  onOpen: PropTypes.func,
  onToggleFavorite: PropTypes.func,
  /** Modo de seleção múltipla: card vira checkbox e clique alterna seleção. */
  selectionMode: PropTypes.bool,
  isSelected: PropTypes.bool,
  onToggleSelect: PropTypes.func
}

// Otimização: Só re-renderiza se as props mudarem profundamente
export default React.memo(TradeCard)
