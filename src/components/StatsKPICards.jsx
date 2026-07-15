import PropTypes from 'prop-types'
import { Activity, Info, TrendingDown } from 'lucide-react'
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
 * Metadados de Max DD para o painel do Resultado Líquido.
 * @param {object|null|undefined} dd
 */
function buildDrawdownFooter(dd) {
  if (!dd) {
    return {
      hasDd: false,
      tone: 'neutral',
      statusLabel: null,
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
      statusLabel: null,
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
      statusLabel: dayLabel ? `Em DD · ${dayLabel}` : 'Em DD',
      tooltip: `${KPI_TOOLTIPS.maxDrawdown}\n${KPI_TOOLTIPS.maxDrawdownRecoveryInProgress}`,
      ariaLabel: dayLabel
        ? `Máximo drawdown ${amountFull} (${pctLabel}%). Ainda em drawdown, ${dayLabel}.`
        : `Máximo drawdown ${amountFull} (${pctLabel}%). Ainda em drawdown.`
    }
  }

  const recoveredLabel =
    Number.isFinite(recoveryDays) && recoveryDays >= 0
      ? `Recuperado em ${Math.trunc(recoveryDays)}d`
      : 'Recuperado'

  return {
    hasDd: true,
    tone: 'recovered',
    amountCompact,
    amountFull,
    pctLabel,
    statusLabel: recoveredLabel,
    tooltip: `${KPI_TOOLTIPS.maxDrawdown}\n${
      Number.isFinite(recoveryDays) && recoveryDays >= 0
        ? KPI_TOOLTIPS.maxDrawdownRecoveryDuration
        : KPI_TOOLTIPS.maxDrawdownRecoveryRecovered
    }`,
    ariaLabel: `Máximo drawdown ${amountFull} (${pctLabel}%), ${recoveredLabel.toLowerCase()}.`
  }
}

function HeroDrawdownPanel({ footer }) {
  if (!footer.hasDd) {
    return (
      <div
        className="perf-hero-dd"
        data-dd-tone="neutral"
        title={footer.tooltip}
        aria-label={footer.ariaLabel}
      >
        <span className="perf-hero-dd__icon" aria-hidden>
          <TrendingDown size={14} strokeWidth={2.25} />
        </span>
        <div className="perf-hero-dd__copy">
          <span className="perf-hero-dd__label">Max drawdown</span>
          <span className="perf-hero-dd__empty">Sem queda no recorte</span>
        </div>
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
      <span className="perf-hero-dd__icon" aria-hidden>
        <TrendingDown size={14} strokeWidth={2.25} />
      </span>

      <div className="perf-hero-dd__copy">
        <span className="perf-hero-dd__label">Max drawdown</span>
        <div className="perf-hero-dd__figures">
          <span className="perf-hero-dd__value" title={`−${footer.amountFull}`}>
            −{footer.amountCompact}
          </span>
          <span className="perf-hero-dd__pct">−{footer.pctLabel}%</span>
        </div>
      </div>

      {footer.statusLabel ? (
        <span className="perf-hero-dd__status">{footer.statusLabel}</span>
      ) : null}
    </div>
  )
}

HeroDrawdownPanel.propTypes = {
  footer: PropTypes.shape({
    hasDd: PropTypes.bool.isRequired,
    tone: PropTypes.string.isRequired,
    amountCompact: PropTypes.string,
    amountFull: PropTypes.string,
    pctLabel: PropTypes.string,
    statusLabel: PropTypes.string,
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
  const flowTotal = netGains + netLosses
  const gainsShare = flowTotal > 0 ? netGains / flowTotal : 0
  const lossesShare = flowTotal > 0 ? netLosses / flowTotal : 0
  const hasFlow = flowTotal > 0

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
          <div className="perf-hero-net-stage">
            <div className="perf-hero-net-hero">
              <span className="perf-hero-net-rail" aria-hidden />
              <div className="perf-hero-net-value kpi-hero-value">
                <KpiHeroAmount
                  className="hero-kpi-amount"
                  fullTitle={formatCurrency(stats.netResult)}
                >
                  {formatCurrencyCompact(stats.netResult)}
                </KpiHeroAmount>
                <span className="perf-hero-net-caption">líquido no período</span>
              </div>
            </div>

            <div
              className="perf-hero-net-compose"
              title="Ganhos e perdas líquidos (após custos e IRRF). A soma compõe o resultado líquido."
              aria-label={`Ganhos líquidos + ${formatCurrency(netGains)} (${winsCount}); perdas líquidas − ${formatCurrency(netLosses)} (${lossesCount}).`}
            >
              <div
                className="perf-hero-net-bar"
                role="img"
                aria-hidden
                style={
                  hasFlow
                    ? {
                        '--net-gains-share': String(gainsShare),
                        '--net-losses-share': String(lossesShare)
                      }
                    : undefined
                }
              >
                {hasFlow ? (
                  <>
                    <span className="perf-hero-net-bar__seg perf-hero-net-bar__seg--gains" />
                    <span className="perf-hero-net-bar__seg perf-hero-net-bar__seg--losses" />
                  </>
                ) : (
                  <span className="perf-hero-net-bar__empty" />
                )}
              </div>

              <div className="perf-hero-net-legs">
                <div className="perf-hero-net-leg perf-hero-net-leg--gains">
                  <span className="perf-hero-net-leg__label">Ganhos</span>
                  <span className="perf-hero-net-leg__value" title={formatCurrency(netGains)}>
                    +{formatCurrencyCompact(netGains)}
                  </span>
                  <span className="perf-hero-net-leg__n">{winsCount}</span>
                </div>
                <div className="perf-hero-net-leg perf-hero-net-leg--losses">
                  <span className="perf-hero-net-leg__label">Perdas</span>
                  <span className="perf-hero-net-leg__value" title={formatCurrency(netLosses)}>
                    −{formatCurrencyCompact(netLosses)}
                  </span>
                  <span className="perf-hero-net-leg__n">{lossesCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="perf-hero-card__footer perf-hero-card__footer--net">
          <HeroDrawdownPanel footer={ddFooter} />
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
