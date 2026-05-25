import PropTypes from 'prop-types'
import { ArrowUp, ArrowDown, Minus, CalendarClock } from 'lucide-react'
import { formatCurrency } from '../utils/math/index'
import './HeaderTodayKpi.css'

/**
 * H1.2 — Mini-KPI persistente "Hoje" no header da página de Performance.
 *
 * Sempre visível (independente do filtro ativo) para servir de heads-up display
 * intraday: o trader pode estar analisando o histórico de 6 meses mas continua
 * vendo no header como está hoje.
 *
 * Estados:
 *   - sem trades hoje: linha discreta cinza ("Sem trades hoje")
 *   - com trades: valor + delta explícito "vs ontem" com seta e sinal
 *
 * @component
 */
const HeaderTodayKpi = ({ pnl, trades, prevPnl }) => {
  const hasTrades = trades > 0

  if (!hasTrades) {
    return (
      <div
        className="header-today-kpi header-today-kpi--idle"
        title="Sem trades registrados hoje. O número começa a aparecer assim que o primeiro trade do dia for fechado."
        aria-label="Sem trades hoje"
      >
        <CalendarClock size={13} className="header-today-kpi__icon" aria-hidden />
        <span className="header-today-kpi__label">Hoje</span>
        <span className="header-today-kpi__sep" aria-hidden />
        <span className="header-today-kpi__value header-today-kpi__value--idle">sem trades</span>
      </div>
    )
  }

  const positive = pnl > 0
  const negative = pnl < 0
  const tone = positive ? 'positive' : negative ? 'negative' : 'neutral'

  // Δ vs ontem — omitido quando hoje e ontem são exatamente R$ 0,00.
  const showDelta = Number.isFinite(prevPnl) && (prevPnl !== 0 || pnl !== 0)
  const deltaValue = pnl - (prevPnl || 0)
  const deltaUp = deltaValue > 0
  const deltaDown = deltaValue < 0
  const deltaFlat = !deltaUp && !deltaDown
  const DeltaIcon = deltaUp ? ArrowUp : deltaDown ? ArrowDown : Minus
  const deltaTone = deltaUp ? 'positive' : deltaDown ? 'negative' : 'neutral'
  const deltaSign = deltaUp ? '+' : deltaDown ? '−' : ''
  const deltaAmount = `${deltaSign}${formatCurrency(Math.abs(deltaValue))}`
  const prevPnlFormatted = formatCurrency(prevPnl || 0)
  const prevPnlSign = (prevPnl || 0) > 0 ? '+' : (prevPnl || 0) < 0 ? '−' : ''

  const deltaTooltip = deltaFlat
    ? `Mesmo resultado de ontem (${prevPnlSign}${formatCurrency(Math.abs(prevPnl || 0))}).`
    : `Resultado de ontem: ${prevPnlSign}${formatCurrency(Math.abs(prevPnl || 0))}. Hoje está ${deltaAmount} em relação a esse valor.`

  const ariaLabel = [
    `Resultado de hoje: ${formatCurrency(pnl)}`,
    `${trades} ${trades === 1 ? 'trade' : 'trades'}`,
    showDelta ? `Comparado com ontem (${prevPnlFormatted}): ${deltaAmount}` : null
  ]
    .filter(Boolean)
    .join('. ')

  return (
    <div
      className={`header-today-kpi header-today-kpi--${tone}`}
      title="Resultado líquido fechado hoje, independente do filtro de período aplicado."
      aria-label={ariaLabel}
    >
      <CalendarClock size={13} className="header-today-kpi__icon" aria-hidden />
      <span className="header-today-kpi__label">Hoje</span>
      <span className="header-today-kpi__sep" aria-hidden />
      <span className={`header-today-kpi__value header-today-kpi__value--${tone}`}>
        {positive ? '+' : ''}
        {formatCurrency(pnl)}
      </span>
      <span className="header-today-kpi__count">
        · {trades} {trades === 1 ? 'trade' : 'trades'}
      </span>
      {showDelta && (
        <span
          className={`header-today-kpi__delta header-today-kpi__delta--${deltaTone}`}
          title={deltaTooltip}
        >
          <DeltaIcon size={11} className="header-today-kpi__delta-icon" aria-hidden />
          <span className="header-today-kpi__delta-value">{deltaAmount}</span>
          <span className="header-today-kpi__delta-label">vs ontem</span>
        </span>
      )}
    </div>
  )
}

HeaderTodayKpi.propTypes = {
  pnl: PropTypes.number.isRequired,
  trades: PropTypes.number.isRequired,
  prevPnl: PropTypes.number
}

HeaderTodayKpi.defaultProps = {
  prevPnl: 0
}

export default HeaderTodayKpi
