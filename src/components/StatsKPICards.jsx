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

function formatPayoffValue(ratio) {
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

/** Saúde do sistema: payoff quando disponível, senão taxa de acerto. */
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

function getSystemCardTooltip(winRatePct) {
  const base = `${KPI_TOOLTIPS.winRate}\n${KPI_TOOLTIPS.payoff}`
  if (winRatePct < 40) {
    return `${base}\nTaxa baixa: exige payoff alto (>2,0) para compensar.`
  }
  if (winRatePct > 60) {
    return `${base}\nAlta precisão: pode aceitar payoff menor.`
  }
  return base
}

/**
 * Metadados de Max DD para a linha do footer do Resultado Líquido.
 * @param {object|null|undefined} dd
 */
function buildDrawdownFooter(dd) {
  if (!dd) {
    return {
      hasDd: false,
      tone: 'neutral',
      chip: null,
      tooltip: KPI_TOOLTIPS.maxDrawdownRecoveryNone,
      ariaLabel: 'Nenhum drawdown no recorte'
    }
  }

  const value = Number(dd.value) || 0
  const pct = Number(dd.percentage) || 0
  const inDrawdown = Boolean(dd.inDrawdown)
  const daysInDd = Number(dd.daysInCurrentDrawdown ?? dd.daysSinceValley)
  const recoveryDays = Number(dd.recoveryDays)

  if (value <= 0) {
    return {
      hasDd: false,
      tone: 'neutral',
      chip: null,
      tooltip: KPI_TOOLTIPS.maxDrawdownRecoveryNone,
      ariaLabel: 'Nenhum drawdown no recorte'
    }
  }

  const amountCompact = formatCurrencyCompact(value)
  const amountFull = formatCurrency(value)
  const pctLabel = Number.isInteger(pct) ? String(Math.trunc(pct)) : pct.toFixed(1)

  if (inDrawdown) {
    const dayLabel =
      Number.isFinite(daysInDd) && daysInDd >= 0 ? `D+${Math.trunc(daysInDd)}` : null
    return {
      hasDd: true,
      tone: 'risk',
      amountCompact,
      amountFull,
      pctLabel,
      chip: dayLabel ? { label: `Em DD · ${dayLabel}` } : { label: 'Em DD' },
      tooltip: `${KPI_TOOLTIPS.maxDrawdown}\n${KPI_TOOLTIPS.maxDrawdownRecoveryInProgress}`,
      ariaLabel: dayLabel
        ? `Máximo drawdown ${amountFull} (${pctLabel}%). Ainda em drawdown, ${dayLabel}.`
        : `Máximo drawdown ${amountFull} (${pctLabel}%). Ainda em drawdown.`
    }
  }

  const recoveredLabel =
    Number.isFinite(recoveryDays) && recoveryDays >= 0
      ? `recuperado em ${Math.trunc(recoveryDays)}d`
      : null

  return {
    hasDd: true,
    tone: 'neutral',
    amountCompact,
    amountFull,
    pctLabel,
    recoveredLabel,
    chip: null,
    tooltip: `${KPI_TOOLTIPS.maxDrawdown}\n${
      recoveredLabel
        ? KPI_TOOLTIPS.maxDrawdownRecoveryDuration
        : KPI_TOOLTIPS.maxDrawdownRecoveryRecovered
    }`,
    ariaLabel: recoveredLabel
      ? `Máximo drawdown ${amountFull} (${pctLabel}%), ${recoveredLabel}.`
      : `Máximo drawdown ${amountFull} (${pctLabel}%). Recuperou o pico.`
  }
}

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

function HeroDrawdownLine({ footer }) {
  if (!footer.hasDd) {
    return (
      <div
        className="perf-hero-dd"
        data-dd-tone="neutral"
        title={footer.tooltip}
        aria-label={footer.ariaLabel}
      >
        <span className="perf-hero-dd__label">Max DD</span>
        <span className="perf-hero-dd__value">—</span>
      </div>
    )
  }

  return (
    <div
      className="perf-hero-dd"
      data-dd-tone={footer.tone}
      title={footer.tooltip}
      aria-label={footer.ariaLabel}
    >
      <span className="perf-hero-dd__label">Max DD</span>
      <span className="perf-hero-dd__metrics">
        <span className="perf-hero-dd__value" title={`−${footer.amountFull}`}>
          −{footer.amountCompact}
        </span>
        <span className="perf-hero-dd__sep" aria-hidden>
          ·
        </span>
        <span className="perf-hero-dd__pct">−{footer.pctLabel}%</span>
        {footer.recoveredLabel ? (
          <span className="perf-hero-dd__recovered-wrap">
            <span className="perf-hero-dd__sep" aria-hidden>
              ·
            </span>
            <span className="perf-hero-dd__recovered">{footer.recoveredLabel}</span>
          </span>
        ) : null}
      </span>
      {footer.chip ? (
        <span className="perf-hero-dd__chip" data-dd-tone={footer.tone}>
          {footer.chip.label}
        </span>
      ) : null}
    </div>
  )
}

HeroDrawdownLine.propTypes = {
  footer: PropTypes.shape({
    hasDd: PropTypes.bool.isRequired,
    tone: PropTypes.string.isRequired,
    amountCompact: PropTypes.string,
    amountFull: PropTypes.string,
    pctLabel: PropTypes.string,
    recoveredLabel: PropTypes.string,
    chip: PropTypes.shape({ label: PropTypes.string }),
    tooltip: PropTypes.string,
    ariaLabel: PropTypes.string
  }).isRequired
}

function StatsKPICards({ stats, windowLabel = 'Intraday' }) {
  if (!stats) return null

  const netTint = stats.netResult > 0 ? 'positive' : stats.netResult < 0 ? 'negative' : 'neutral'

  const winRatePct = Number(stats.winRate.percentage) || 0
  const payoffDisplay = formatPayoffValue(stats.riskReturnRatio)
  const winRateDisplay = formatWinRateValue(winRatePct)
  const systemHealthTone = getSystemHealthTone(stats.riskReturnRatio, winRatePct)
  const systemTooltip = getSystemCardTooltip(winRatePct)

  const netGains = Math.max(0, Number(stats.netGains) || 0)
  const netLosses = Math.abs(Math.min(0, Number(stats.netLosses) || 0))
  const winsCount = Number(stats.winRate?.wins) || 0
  const lossesCount = Number(stats.winRate?.losses) || 0

  const sparklineData = stats.equityCurve?.data
  const ddFooter = buildDrawdownFooter(stats.maxDrawdown)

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

        <div className="perf-hero-card__footer perf-hero-card__footer--net">
          <HeroSparkline data={sparklineData} tone={netTint} />
          <HeroDrawdownLine footer={ddFooter} />
        </div>
      </div>

      <div
        className="bento-card perf-hero-card perf-hero-card--system"
        data-kpi-health={systemHealthTone}
        title={systemTooltip}
      >
        <div className="perf-hero-card__header">
          <span className="bento-card-title">Sistema</span>
          <span className="perf-hero-info" title={systemTooltip} aria-label={systemTooltip}>
            <Info size={14} aria-hidden />
          </span>
        </div>

        <div className="perf-hero-card__body perf-hero-card__body--system">
          <div
            className="perf-hero-system"
            role="group"
            aria-label={
              payoffDisplay
                ? `Taxa de acerto ${winRateDisplay}%. Payoff médio ${payoffDisplay}x.`
                : `Taxa de acerto ${winRateDisplay}%.`
            }
          >
            <div className="perf-hero-system__metric" title={KPI_TOOLTIPS.winRate}>
              <span className="perf-hero-system__value">
                <span className="perf-hero-system__num">{winRateDisplay}</span>
                <span className="perf-hero-system__sym" aria-hidden>
                  %
                </span>
              </span>
              <span className="perf-hero-system__label">acerto</span>
            </div>

            <span className="perf-hero-system__divider" aria-hidden />

            <div
              className="perf-hero-system__metric"
              data-kpi-health={systemHealthTone}
              title={KPI_TOOLTIPS.payoff}
            >
              {payoffDisplay ? (
                <span className="perf-hero-system__value perf-hero-system__value--payoff">
                  <span className="perf-hero-system__num">{payoffDisplay}</span>
                  <span className="perf-hero-system__sym" aria-hidden>
                    x
                  </span>
                </span>
              ) : (
                <span className="perf-hero-system__value perf-hero-system__value--empty">—</span>
              )}
              <span className="perf-hero-system__label">payoff</span>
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
    maxDrawdown: PropTypes.shape({
      value: PropTypes.number,
      percentage: PropTypes.number,
      inDrawdown: PropTypes.bool,
      daysInCurrentDrawdown: PropTypes.number,
      daysSinceValley: PropTypes.number,
      recoveryDays: PropTypes.number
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
