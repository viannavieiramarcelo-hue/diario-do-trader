import React, { useMemo, useCallback, useState } from 'react'
import PropTypes from 'prop-types'
import { tradePropType } from '../types/tradePropTypes'
import './TradeCard.css'
import {
  calculateTradeResult,
  calculateDuration,
  formatCurrency,
  formatTime,
  OP_BUY
} from '../utils'
import { isTradeIncomplete } from '../utils/tradeFilters'
import { Check, Star, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import TradeQuickComplete from './TradeQuickComplete'

/**
 * Card do Diário — réplica do mockup dark premium:
 * topo (tape à esquerda, horário/favorito à direita) → tese completa
 * (setup, contexto, tags) ou box "Execução Quantitativa" quando incompleto
 * → rodapé com R$ / pts.
 */

function formatPontosLabel(pontos) {
  const rounded = Math.round(pontos * 10) / 10
  const body = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
  return `${rounded >= 0 ? '+' : ''}${body} pts`
}

function formatPriceBR(value) {
  if (value == null) return '—'
  return Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

/** Bloco financeiro do rodapé: R$ grande + pontos abaixo. */
function TradeCardMoney({ result, resultSignal }) {
  const { pontos, bruto, isFechado } = result
  if (!isFechado) {
    return <span className="trade-card__open">Em andamento</span>
  }
  return (
    <div className="trade-card__money">
      <span className={`trade-card__pnl trade-card__pnl--${resultSignal}`}>
        {formatCurrency(bruto)}
      </span>
      <span className="trade-card__pts">{formatPontosLabel(pontos)}</span>
    </div>
  )
}

TradeCardMoney.propTypes = {
  result: PropTypes.shape({
    pontos: PropTypes.number,
    bruto: PropTypes.number,
    isFechado: PropTypes.bool
  }).isRequired,
  resultSignal: PropTypes.oneOf(['gain', 'loss', 'open', 'flat']).isRequired
}

/**
 * Corpo para trades incompletos (sem sinal comportamental):
 * box "Execução Quantitativa" + caminho rápido inline (chips).
 */
function QuantitativeTradeCard({
  trade,
  result,
  resultSignal,
  onEdit,
  allowQuickComplete,
  drawdownMode = false
}) {
  const [quickOpen, setQuickOpen] = useState(false)
  const duration =
    trade.datetime_entrada && trade.datetime_saida
      ? calculateDuration(trade.datetime_entrada, trade.datetime_saida)
      : '—'

  return (
    <>
      <div className="trade-card__quantbox">
        <span className="trade-card__quantbox-label" aria-hidden="true">
          Execução Quantitativa
        </span>
        <dl className="trade-card__quantbox-grid" aria-label="Execução quantitativa">
          <div className="trade-card__quantbox-cell">
            <dt>Entrada</dt>
            <dd>{formatPriceBR(trade.preco_entrada)}</dd>
          </div>
          <div className="trade-card__quantbox-cell">
            <dt>Saída</dt>
            <dd>{formatPriceBR(trade.preco_saida)}</dd>
          </div>
          <div className="trade-card__quantbox-cell">
            <dt>Tempo Pos.</dt>
            <dd>{duration}</dd>
          </div>
        </dl>
      </div>

      {allowQuickComplete && quickOpen ? (
        <TradeQuickComplete
          trade={trade}
          onOpenFull={drawdownMode ? undefined : onEdit}
          drawdownMode={drawdownMode}
        />
      ) : null}

      <footer className="trade-card__result">
        <TradeCardMoney result={result} resultSignal={resultSignal} />
        {allowQuickComplete ? (
          <div className="trade-card__cta-group">
            <button
              type="button"
              className="trade-card__cta"
              aria-expanded={quickOpen}
              onClick={(event) => {
                event.stopPropagation()
                setQuickOpen((open) => !open)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
              }}
            >
              {quickOpen ? 'Recolher' : 'Completar em 10s'}
            </button>
            {typeof onEdit === 'function' && !quickOpen && !drawdownMode ? (
              <button
                type="button"
                className="trade-card__cta trade-card__cta--ghost"
                onClick={(event) => {
                  event.stopPropagation()
                  onEdit(trade)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
                }}
              >
                Diário completo
              </button>
            ) : null}
          </div>
        ) : null}
      </footer>
    </>
  )
}

QuantitativeTradeCard.propTypes = {
  trade: tradePropType.isRequired,
  result: TradeCardMoney.propTypes.result,
  resultSignal: PropTypes.oneOf(['gain', 'loss', 'open', 'flat']).isRequired,
  onEdit: PropTypes.func,
  allowQuickComplete: PropTypes.bool,
  drawdownMode: PropTypes.bool
}

/** Corpo completo: setup como título, contexto em prosa, tags e P&L. */
function NarrativeTradeCard({ trade, result, resultSignal }) {
  const { setup, contexto, contexto_mercado, estado_emocional } = trade

  const setupText = setup?.trim()
  const contextoText = contexto?.trim()

  return (
    <>
      <div className="trade-card__thesis">
        <p className="trade-card__setup" title={setupText || undefined}>
          {setupText}
        </p>
        {contextoText ? <p className="trade-card__context">{contextoText}</p> : null}
        {(contexto_mercado || estado_emocional) && (
          <ul className="trade-card__tags" aria-label="Contexto operacional">
            {contexto_mercado && <li className="trade-card__tag">{contexto_mercado}</li>}
            {estado_emocional && (
              <li className="trade-card__tag trade-card__tag--emotion">{estado_emocional}</li>
            )}
          </ul>
        )}
      </div>

      <footer className="trade-card__result">
        <TradeCardMoney result={result} resultSignal={resultSignal} />
      </footer>
    </>
  )
}

NarrativeTradeCard.propTypes = {
  trade: tradePropType.isRequired,
  result: TradeCardMoney.propTypes.result,
  resultSignal: PropTypes.oneOf(['gain', 'loss', 'open', 'flat']).isRequired
}

function TradeCard({
  trade,
  onOpen,
  onEdit,
  onToggleFavorite,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  drawdownMode = false
}) {
  const { id, ativo, setup, datetime_entrada, tipo_operacao, is_favorite } = trade

  const incomplete = isTradeIncomplete(trade)
  const result = useMemo(() => calculateTradeResult(trade), [trade])
  const { bruto, isFechado } = result
  const resultSignal = !isFechado
    ? 'open'
    : bruto > 0
      ? 'gain'
      : bruto < 0
        ? 'loss'
        : 'flat'
  const isLong = tipo_operacao === OP_BUY
  const timeLabel = datetime_entrada ? formatTime(datetime_entrada) : '—'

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
    const setupTxt = setup?.trim()
      ? `setup ${setup.trim()}`
      : 'execução quantitativa incompleta'
    const resultadoTxt = isFechado
      ? `resultado bruto ${
          bruto > 0 ? 'positivo' : bruto < 0 ? 'negativo' : 'neutro (breakeven)'
        } ${formatCurrency(bruto)}`
      : 'trade em aberto'
    const ativoTxt = ativo || 'ativo desconhecido'
    const acao = selectionMode
      ? `Pressione Enter para ${isSelected ? 'desmarcar' : 'selecionar'}.`
      : 'Pressione Enter para abrir.'
    return `Trade ${ativoTxt}, ${direcao}, ${timeLabel}, ${setupTxt}, ${resultadoTxt}. ${acao}`
  }, [ativo, tipo_operacao, timeLabel, setup, isFechado, bruto, selectionMode, isSelected])

  const SideArrow = isLong ? ArrowUpRight : ArrowDownRight

  return (
    <article
      className={[
        'trade-card',
        incomplete ? 'trade-card--quant' : '',
        selectionMode ? 'is-selectable' : '',
        isSelected ? 'is-selected' : ''
      ]
        .filter(Boolean)
        .join(' ')}
      data-result={resultSignal}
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

      <div className="trade-card__body">
        <header className="trade-card__top">
          <p className="trade-card__tape">
            <span className="trade-card__asset">{ativo || '—'}</span>
            {tipo_operacao ? (
              <span
                className={`trade-card__side ${
                  isLong ? 'trade-card__side--long' : 'trade-card__side--short'
                }`}
              >
                <SideArrow size={13} aria-hidden="true" />
                {tipo_operacao}
              </span>
            ) : null}
          </p>
          <span className="trade-card__top-right">
            <time className="trade-card__time" dateTime={datetime_entrada || undefined}>
              {timeLabel}
            </time>
            {!selectionMode && (
              <button
                type="button"
                className={`trade-card__fav ${is_favorite ? 'is-active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation()
                  if (typeof onToggleFavorite === 'function') {
                    onToggleFavorite(id, !is_favorite)
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
                }}
                aria-pressed={Boolean(is_favorite)}
                aria-label={is_favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                title={is_favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              >
                <Star width={14} height={14} fill={is_favorite ? 'currentColor' : 'none'} />
              </button>
            )}
          </span>
        </header>

        {incomplete ? (
          <QuantitativeTradeCard
            trade={trade}
            result={result}
            resultSignal={resultSignal}
            onEdit={selectionMode ? undefined : onEdit}
            allowQuickComplete={!selectionMode}
            drawdownMode={drawdownMode}
          />
        ) : (
          <NarrativeTradeCard trade={trade} result={result} resultSignal={resultSignal} />
        )}
      </div>
    </article>
  )
}

TradeCard.propTypes = {
  trade: tradePropType.isRequired,
  onOpen: PropTypes.func,
  onEdit: PropTypes.func,
  onToggleFavorite: PropTypes.func,
  selectionMode: PropTypes.bool,
  isSelected: PropTypes.bool,
  onToggleSelect: PropTypes.func,
  drawdownMode: PropTypes.bool
}

export default React.memo(TradeCard)
