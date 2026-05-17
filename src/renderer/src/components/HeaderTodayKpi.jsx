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
 *   - com trades: valor + delta vs mesmo período (ontem) com seta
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

  // Δ vs ontem em valor absoluto (apenas quando há sinal de comparação:
  // operou hoje E operou ontem). Caso contrário, omite o delta para evitar
  // microcopy ambíguo ("vs R$ 0,00").
  const showDelta = Number.isFinite(prevPnl) && (prevPnl !== 0 || pnl !== 0)
  const deltaValue = pnl - (prevPnl || 0)
  const deltaUp = deltaValue > 0
  const deltaDown = deltaValue < 0
  const DeltaIcon = deltaUp ? ArrowUp : deltaDown ? ArrowDown : Minus
  const deltaTone = deltaUp ? 'positive' : deltaDown ? 'negative' : 'neutral'

  const ariaLabel = [
    `Resultado de hoje: ${formatCurrency(pnl)}`,
    `${trades} ${trades === 1 ? 'trade' : 'trades'}`,
    showDelta
      ? `Diferença vs ontem: ${deltaValue >= 0 ? 'mais' : 'menos'} ${formatCurrency(Math.abs(deltaValue))}`
      : null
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
          title={`Diferença em relação ao mesmo intervalo de ontem (${formatCurrency(prevPnl || 0)}).`}
        >
          <DeltaIcon size={11} aria-hidden />
          {formatCurrency(Math.abs(deltaValue))}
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
