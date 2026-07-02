import PropTypes from 'prop-types'
import { Activity, Info } from 'lucide-react'
import { formatCurrency, formatCurrencyCompact } from '../utils/math/index'
import { KPI_TOOLTIPS } from '../utils/performanceTooltips'

/** Valor hero KPI: ellipsis + tooltip/aria com número integral. */
function KpiHeroAmount({ children, fullTitle, className = '', style }) {
  const title = fullTitle ?? (typeof children === 'string' ? children : undefined)
  return (
    <span
      className={['kpi-hero-value__amount', className].filter(Boolean).join(' ')}
      style={style}
      title={title}
      aria-label={title}
    >
      {children}
    </span>
  )
}

KpiHeroAmount.propTypes = {
  children: PropTypes.node.isRequired,
  fullTitle: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object
}

function winRateProgressTone(percentage) {
  if (percentage >= 55) return 'strong'
  if (percentage >= 45) return 'mid'
  return 'weak'
}

function formatWinRateValue(percentage) {
  const n = Number(percentage) || 0
  const rounded = Math.round(n * 10) / 10
  return Number.isInteger(rounded) ? String(Math.trunc(rounded)) : rounded.toFixed(1)
}

function formatPayoffBadgeValue(ratio) {
  const n = Number(ratio)
  if (!Number.isFinite(n) || n <= 0) return null
  return n.toFixed(2)
}

function getPayoffTone(ratio) {
  const n = Number(ratio)
  if (!Number.isFinite(n) || n <= 0) return 'neutral'
  if (n < 1.0) return 'negative'
  if (n < 1.5) return 'neutral'
  if (n >= 2.0) return 'excellent'
  return 'positive'
}

/** Saúde do sistema para tinta do card + anel: payoff quando disponível, senão taxa de acerto. */
function getSystemHealthTone(ratio, winRatePct) {
  const n = Number(ratio)
  if (Number.isFinite(n) && n > 0) {
    return getPayoffTone(ratio)
  }
  const wrTone = winRateProgressTone(winRatePct)
  if (wrTone === 'strong') return 'positive'
  if (wrTone === 'mid') return 'neutral'
  return 'negative'
}

const WINRATE_RING_RADIUS = 45
const WINRATE_INNER_RADIUS = 36
const WINRATE_RING_CIRC = 2 * Math.PI * WINRATE_RING_RADIUS

/** Sparkline mínima a partir da curva de equity financeira. */
function HeroSparkline({ data, tone = 'neutral' }) {
  const series = Array.isArray(data) ? data.filter((v) => Number.isFinite(Number(v))) : []
  if (series.length < 2) return null

  const width = 320
  const height = 36
  const min = Math.min(...series)
  const max = Math.max(...series)
  const range = max - min || 1
  const padY = 4

  const points = series
    .map((v, i) => {
      const x = (i / (series.length - 1)) * width
      const y = height - padY - ((Number(v) - min) / range) * (height - padY * 2)
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg
      className="perf-hero-sparkline"
      data-sparkline-tone={tone}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <polyline points={points} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

HeroSparkline.propTypes = {
  data: PropTypes.arrayOf(PropTypes.number),
  tone: PropTypes.oneOf(['positive', 'negative', 'neutral'])
}

function StatsKPICards({ stats, windowLabel = 'Intraday' }) {
  if (!stats) return null

  const netTint = stats.netResult > 0 ? 'positive' : stats.netResult < 0 ? 'negative' : 'neutral'

  const winRatePct = Number(stats.winRate.percentage) || 0
  const payoffBadgeValue = formatPayoffBadgeValue(stats.riskReturnRatio)
  const winRateClamped = Math.max(0, Math.min(100, winRatePct))
  const winRateRingOffset = WINRATE_RING_CIRC - (winRateClamped / 100) * WINRATE_RING_CIRC
  const winRateDisplay = formatWinRateValue(winRatePct)
  const systemHealthTone = getSystemHealthTone(stats.riskReturnRatio, winRatePct)

  const netGains = Math.max(0, Number(stats.netGains) || 0)
  const netLosses = Math.abs(Math.min(0, Number(stats.netLosses) || 0))
  const winsCount = Number(stats.winRate?.wins) || 0
  const lossesCount = Number(stats.winRate?.losses) || 0

  const sparklineData = stats.equityCurve?.data

  return (
    <>
      <div
        className="bento-card perf-hero-card perf-hero-card--net"
        data-kpi-net={netTint}
        title={KPI_TOOLTIPS.netResult}
      >
        <div className="perf-hero-card__header">
          <span className="bento-card-title">Resultado Líquido</span>
          <span className="perf-hero-badge" title="Recorte ativo">
            <Activity size={12} aria-hidden />
            {windowLabel}
          </span>
        </div>

        <div className="perf-hero-card__body perf-hero-card__body--net">
          <div className="perf-hero-net-panel">
            <div className="perf-hero-net-value kpi-hero-value">
              <KpiHeroAmount
                className="hero-kpi-amount"
                fullTitle={formatCurrency(stats.netResult)}
                style={{
                  color:
                    stats.netResult > 0
                      ? 'var(--priority-pnl)'
                      : stats.netResult < 0
                        ? 'var(--priority-risk)'
                        : 'var(--cor-texto)'
                }}
              >
                {formatCurrencyCompact(stats.netResult)}
              </KpiHeroAmount>
            </div>

            <div
              className="perf-hero-flow"
              title="Ganhos e perdas líquidos (após custos e IRRF). A soma compõe o resultado líquido."
              aria-label={`Ganhos líquidos + ${formatCurrency(netGains)} (${winsCount}); perdas líquidas − ${formatCurrency(netLosses)} (${lossesCount}).`}
            >
              <div className="perf-hero-flow__row perf-hero-flow__row--gains">
                <span className="perf-hero-flow__value" title={formatCurrency(netGains)}>
                  +{formatCurrencyCompact(netGains)}
                </span>
                <span className="perf-hero-flow__n">{winsCount}</span>
              </div>
              <div className="perf-hero-flow__row perf-hero-flow__row--losses">
                <span className="perf-hero-flow__value" title={formatCurrency(netLosses)}>
                  −{formatCurrencyCompact(netLosses)}
                </span>
                <span className="perf-hero-flow__n">{lossesCount}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="perf-hero-card__footer">
          <HeroSparkline data={sparklineData} tone={netTint} />
        </div>
      </div>

      <div
        className="bento-card perf-hero-card perf-hero-card--winrate"
        data-kpi-health={systemHealthTone}
        title={
          stats.winRate.percentage < 40
            ? `${KPI_TOOLTIPS.winRate}\nTaxa baixa: exige payoff alto (>2,0) para compensar.`
            : stats.winRate.percentage > 60
              ? `${KPI_TOOLTIPS.winRate}\nAlta precisão: pode aceitar payoff menor.`
              : KPI_TOOLTIPS.winRate
        }
      >
        <div className="perf-hero-card__header">
          <span className="bento-card-title">Taxa de Acerto</span>
          <span className="perf-hero-info" title={KPI_TOOLTIPS.winRate} aria-label={KPI_TOOLTIPS.winRate}>
            <Info size={14} aria-hidden />
          </span>
        </div>

        <div className="perf-hero-card__body perf-hero-card__body--centered">
          <div
            className="winrate-kpi-donut"
            role="img"
            aria-label={
              payoffBadgeValue
                ? `Taxa de acerto ${winRateDisplay}%. Payoff médio ${payoffBadgeValue}x.`
                : `Taxa de acerto ${winRateDisplay}%.`
            }
          >
            <svg className="winrate-kpi-donut__svg" viewBox="0 0 100 100" aria-hidden>
              <circle className="winrate-kpi-donut__inner" cx="50" cy="50" r={WINRATE_INNER_RADIUS} />
              <circle className="winrate-kpi-donut__track" cx="50" cy="50" r={WINRATE_RING_RADIUS} />
              <circle
                className="winrate-kpi-donut__fill"
                cx="50"
                cy="50"
                r={WINRATE_RING_RADIUS}
                strokeDasharray={WINRATE_RING_CIRC}
                strokeDashoffset={winRateRingOffset}
              />
            </svg>
            <div className="winrate-kpi-donut__center">
              <div className="winrate-kpi-donut__rate">
                <span className="winrate-kpi-donut__value">{winRateDisplay}</span>
                <span className="winrate-kpi-donut__sym" aria-hidden>
                  %
                </span>
              </div>
              {payoffBadgeValue ? (
                <span
                  className="winrate-kpi-donut__payoff"
                  data-kpi-health={systemHealthTone}
                  title={KPI_TOOLTIPS.payoff}
                >
                  {payoffBadgeValue}x
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

StatsKPICards.propTypes = {
  stats: PropTypes.shape({
    netResult: PropTypes.number,
    netGains: PropTypes.number,
    netLosses: PropTypes.number,
    equityCurve: PropTypes.shape({
      data: PropTypes.arrayOf(PropTypes.number)
    }),
    winRate: PropTypes.shape({
      percentage: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      wins: PropTypes.number,
      losses: PropTypes.number,
      total: PropTypes.number
    }),
    riskReturnRatio: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  }).isRequired,
  windowLabel: PropTypes.string
}

export default StatsKPICards
