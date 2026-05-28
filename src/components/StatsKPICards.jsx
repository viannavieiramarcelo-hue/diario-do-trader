import PropTypes from 'prop-types'
import { formatCurrency } from '../utils/math/index'
import { KPI_TOOLTIPS } from '../utils/performanceTooltips'

function formatDelta(current, previous, options = {}) {
  if (previous == null || !Number.isFinite(previous)) return null
  if (!Number.isFinite(current)) return null

  const diff = current - previous
  if (Math.abs(diff) < (options.epsilon ?? 0.001)) {
    return { text: 'estável', tone: 'neutral' }
  }

  const tone = options.invert
    ? diff > 0
      ? 'negative'
      : 'positive'
    : diff > 0
      ? 'positive'
      : 'negative'

  const sign = diff > 0 ? '+' : '−'

  if (options.format === 'currency') {
    return { text: `${sign}${formatCurrency(Math.abs(diff))}`, tone }
  }

  if (Math.abs(previous) > 0.01 && options.format === 'pct-of-prev') {
    const pct = (diff / Math.abs(previous)) * 100
    return { text: `${diff > 0 ? '+' : ''}${pct.toFixed(0)}%`, tone }
  }

  return { text: `${sign}${Math.abs(diff).toFixed(1)}${options.suffix ?? 'pp'}`, tone }
}

function maxDrawdownRecoveryTooltip(maxDrawdown) {
  if (!maxDrawdown) return undefined
  if (maxDrawdown.inDrawdown) return KPI_TOOLTIPS.maxDrawdownRecoveryInProgress
  if (maxDrawdown.recoveryDays != null) return KPI_TOOLTIPS.maxDrawdownRecoveryDuration
  if (maxDrawdown.value === 0) return KPI_TOOLTIPS.maxDrawdownRecoveryNone
  return KPI_TOOLTIPS.maxDrawdownRecoveryRecovered
}

function CompareBadge({ delta, hint }) {
  if (!delta) return null
  return (
    <span
      className={`bento-kpi-compare bento-kpi-compare--${delta.tone}`}
      title={hint || KPI_TOOLTIPS.comparePeriod}
    >
      {delta.text}
      <span className="bento-kpi-compare__hint">vs ant.</span>
    </span>
  )
}

CompareBadge.propTypes = {
  delta: PropTypes.shape({
    text: PropTypes.string.isRequired,
    tone: PropTypes.oneOf(['positive', 'negative', 'neutral']).isRequired
  }),
  hint: PropTypes.string
}

const formatShortDate = (iso) => {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

function PeriodDeltaChip({ label, periodLabel, pnl, trades, prevPnl, prevTrades }) {
  const isZero = pnl === 0 && trades === 0
  const tone = pnl > 0 ? 'positive' : pnl < 0 ? 'negative' : 'neutral'
  const sign = pnl > 0 ? '+' : pnl < 0 ? '−' : ''

  let deltaText = null
  if (prevTrades > 0 || trades > 0) {
    const diff = pnl - prevPnl
    if (Math.abs(prevPnl) > 0.01) {
      const pct = (diff / Math.abs(prevPnl)) * 100
      const pctRounded = Math.abs(pct) >= 1000 ? Math.round(pct) : pct.toFixed(0)
      deltaText = `${pct > 0 ? '+' : ''}${pctRounded}% vs ${periodLabel} ant.`
    } else if (Math.abs(diff) > 0.01) {
      deltaText = `${diff > 0 ? '+' : '−'}${formatCurrency(Math.abs(diff))} vs ${periodLabel} ant.`
    }
  }

  const tooltip = isZero
    ? `${label}: sem trades fechados neste recorte.`
    : `${label}: ${trades} trade(s), P&L líquido ${sign}${formatCurrency(Math.abs(pnl))}.${
        prevTrades > 0 || prevPnl !== 0
          ? `\nPeríodo anterior: ${prevTrades} trade(s), ${prevPnl >= 0 ? '+' : '−'}${formatCurrency(Math.abs(prevPnl))}.`
          : '\nPeríodo anterior: sem trades.'
      }${deltaText ? `\n${deltaText}` : ''}`

  return (
    <div className={`hero-kpi-chip hero-kpi-chip--${tone}`} title={tooltip} aria-label={tooltip}>
      <span className="hero-kpi-chip__label">{label}</span>
      <span className="hero-kpi-chip__value">
        {isZero ? '—' : `${sign}${formatCurrency(Math.abs(pnl))}`}
      </span>
    </div>
  )
}

PeriodDeltaChip.propTypes = {
  label: PropTypes.string.isRequired,
  periodLabel: PropTypes.string.isRequired,
  pnl: PropTypes.number.isRequired,
  trades: PropTypes.number.isRequired,
  prevPnl: PropTypes.number,
  prevTrades: PropTypes.number
}

function winRateProgressTone(percentage) {
  if (percentage >= 55) return 'strong'
  if (percentage >= 45) return 'mid'
  return 'weak'
}

function drawdownCardTone(percentage) {
  const pct = Number(percentage) || 0
  if (pct > 30) return 'elevated'
  if (pct <= 10) return 'contained'
  return 'moderate'
}

/** Situação de recuperação abaixo do valor — sem repetir % ou R$ do topo. */
function buildDrawdownMeta(maxDrawdown) {
  if (!maxDrawdown) {
    return { status: '—', tone: 'neutral' }
  }

  let status = 'Recuperado'
  let tone = 'ok'

  if (maxDrawdown.inDrawdown) {
    const days = maxDrawdown.daysInCurrentDrawdown ?? maxDrawdown.daysSinceValley
    const dayPart = days != null ? ` · D+${days}` : ''
    const stillAtMaxValley =
      Math.abs((maxDrawdown.currentDrawdown || 0) - (maxDrawdown.value || 0)) < 0.01

    tone = 'active'
    status = stillAtMaxValley
      ? `Recuperação em curso${dayPart}`
      : `Ainda abaixo do pico${dayPart}`
  } else if (maxDrawdown.recoveryDays != null) {
    status = `Recuperado em ${maxDrawdown.recoveryDays} dia${maxDrawdown.recoveryDays === 1 ? '' : 's'}`
  } else if (maxDrawdown.value === 0) {
    status = 'Sem queda no recorte'
  }

  return { status, tone }
}

function DrawdownMeta({ maxDrawdown, tooltip }) {
  const meta = buildDrawdownMeta(maxDrawdown)

  return (
    <div className="winrate-kpi-metrics dd-card__meta" title={tooltip}>
      {maxDrawdown && maxDrawdown.percentage > 0 ? (
        <div className="winrate-kpi-row">
          <span className="winrate-kpi-row__label">Do pico</span>
          <span className="winrate-kpi-row__value" style={{ fontWeight: '700' }}>
            −{maxDrawdown.percentage}%
          </span>
        </div>
      ) : (
        <div className="winrate-kpi-row dd-card__meta-align" aria-hidden="true">
          <span className="winrate-kpi-row__label">Payoff</span>
          <span className="winrate-kpi-row__value">0,00</span>
        </div>
      )}
      <div
        className={`winrate-kpi-row dd-card__status-row dd-card__status-line--${meta.tone}`}
        role="status"
      >
        <span className={`dd-card__status-dot dd-card__status-dot--${meta.tone}`} aria-hidden />
        <span className="dd-card__status-text">{meta.status}</span>
      </div>
    </div>
  )
}

DrawdownMeta.propTypes = {
  maxDrawdown: PropTypes.object,
  tooltip: PropTypes.string
}

function formatWinRateValue(percentage) {
  const n = Number(percentage) || 0
  const rounded = Math.round(n * 10) / 10
  return Number.isInteger(rounded) ? String(Math.trunc(rounded)) : rounded.toFixed(1)
}

/** Barra de progresso da taxa de acerto (valor no padrão bento-card-value). */
function WinRateBar({ percentage }) {
  const pct = Math.min(100, Math.max(0, Number(percentage) || 0))
  const tone = winRateProgressTone(pct)
  return (
    <div
      className={`winrate-kpi-bar winrate-kpi-bar--${tone}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Progresso da taxa de acerto: ${pct}%`}
    >
      <div className="winrate-kpi-bar__track">
        <div className="winrate-kpi-bar__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

WinRateBar.propTypes = {
  percentage: PropTypes.number.isRequired
}

function StatsKPICards({ stats, periodDeltas, previousStats }) {
  if (!stats) return null

  const netTint = stats.netResult > 0 ? 'positive' : stats.netResult < 0 ? 'negative' : 'neutral'

  const totalGains = Math.max(0, stats.totalGains || 0)
  const totalLossesAbs = Math.abs(stats.totalLosses || 0)

  const deltas = periodDeltas || {
    today: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
    d7: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
    d30: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
    sparkline: []
  }

  const previousAvailable = !!previousStats && !previousStats.isEmpty
  const compareHint = previousStats?.rangeLabel
    ? `Comparado com ${previousStats.rangeLabel} (${previousStats.totalTrades} trades).`
    : undefined
  const netDelta = previousAvailable
    ? formatDelta(stats.netResult, previousStats.netResult, { format: 'currency' })
    : null
  const winRateDelta = previousAvailable
    ? formatDelta(stats.winRate?.percentage, previousStats.winRate?.percentage, { suffix: 'pp' })
    : null
  const ddDelta = previousAvailable
    ? formatDelta(stats.maxDrawdown?.percentage, previousStats.maxDrawdown?.percentage, {
        invert: true,
        suffix: 'pp'
      })
    : null

  const payoffNum = Number(stats.riskReturnRatio)
  const payoffTone =
    Number.isFinite(payoffNum) && payoffNum >= 1
      ? 'ok'
      : Number.isFinite(payoffNum)
        ? 'low'
        : 'neutral'

  const winRatePct = Number(stats.winRate.percentage) || 0
  const ddTone = drawdownCardTone(stats.maxDrawdown.percentage)
  const ddMetaTooltip =
    (ddTone === 'elevated'
      ? `${KPI_TOOLTIPS.maxDrawdown}\nDD elevado: revise tamanho de posição e volatilidade.`
      : ddTone === 'contained'
        ? `${KPI_TOOLTIPS.maxDrawdown}\nDD contido: gestão de risco conservadora.`
        : KPI_TOOLTIPS.maxDrawdown) +
    (stats.maxDrawdown.peakDate
      ? `\nPico → Vale: ${formatShortDate(stats.maxDrawdown.peakDate) || '—'} → ${formatShortDate(stats.maxDrawdown.valleyDate) || '—'}`
      : '') +
    (stats.maxDrawdown.recoveryDays != null
      ? `\nDias de recuperação: ${stats.maxDrawdown.recoveryDays}`
      : '')

  return (
    <div className="stats-kpi-row">
      <div
        className="bento-card area-kpi-1 hero-kpi-card"
        data-kpi-net={netTint}
        title={KPI_TOOLTIPS.netResult}
      >
        <div className="bento-card-header">
          <span className="bento-card-title">Resultado Líquido</span>
        </div>

        <div
          className={`hero-kpi-value ${
            stats.netResult >= 0
              ? 'bento-card-value--pnl-positive'
              : 'bento-card-value--pnl-negative'
          }`}
        >
          {formatCurrency(stats.netResult)}
          {netDelta && <CompareBadge delta={netDelta} hint={compareHint} />}
        </div>

        {(totalGains > 0 || totalLossesAbs > 0) && (
          <p className="hero-kpi-composition" aria-label="Composição de ganhos e perdas no recorte">
            <span className="hero-kpi-composition__gains">+{formatCurrency(totalGains)}</span>
            <span className="hero-kpi-composition__sep" aria-hidden>
              ·
            </span>
            <span className="hero-kpi-composition__losses">−{formatCurrency(totalLossesAbs)}</span>
          </p>
        )}

        <div className="hero-kpi-chips" role="group" aria-label="Resultado em janelas recentes">
          <PeriodDeltaChip
            label="Hoje"
            periodLabel="ontem"
            pnl={deltas.today.pnl}
            trades={deltas.today.trades}
            prevPnl={deltas.today.prevPnl}
            prevTrades={deltas.today.prevTrades}
          />
          <PeriodDeltaChip
            label="7d"
            periodLabel="7d"
            pnl={deltas.d7.pnl}
            trades={deltas.d7.trades}
            prevPnl={deltas.d7.prevPnl}
            prevTrades={deltas.d7.prevTrades}
          />
          <PeriodDeltaChip
            label="30d"
            periodLabel="30d"
            pnl={deltas.d30.pnl}
            trades={deltas.d30.trades}
            prevPnl={deltas.d30.prevPnl}
            prevTrades={deltas.d30.prevTrades}
          />
        </div>
      </div>

      <div
        className="bento-card area-kpi-2 winrate-kpi-card"
        data-winrate-tone={winRateProgressTone(winRatePct)}
        title={
          stats.winRate.percentage < 40
            ? `${KPI_TOOLTIPS.winRate}\nTaxa baixa: exige payoff alto (>2,0) para compensar.`
            : stats.winRate.percentage > 60
              ? `${KPI_TOOLTIPS.winRate}\nAlta precisão: pode aceitar payoff menor.`
              : KPI_TOOLTIPS.winRate
        }
      >
        <div className="bento-card-header">
          <span className="bento-card-title">Taxa de Acerto</span>
        </div>

        <div className="winrate-kpi-core">
          <div className="winrate-kpi-value">
            <span className="winrate-kpi-value__num">{formatWinRateValue(winRatePct)}</span>
            <span className="winrate-kpi-value__sym" aria-hidden>
              %
            </span>
            {winRateDelta ? <CompareBadge delta={winRateDelta} hint={compareHint} /> : null}
          </div>
          <WinRateBar percentage={winRatePct} />
        </div>

        <div
          className="winrate-kpi-metrics"
          title={`${KPI_TOOLTIPS.payoff}\nAmostra: ${stats.winRate.wins}V${(stats.winRate.breakeven || 0) > 0 ? ` · ${stats.winRate.breakeven}BE` : ''} · ${stats.winRate.losses}D (${stats.winRate.total} fechados).`}
        >
          <div className="winrate-kpi-row">
            <span className="winrate-kpi-row__label">Payoff</span>
            <span className={`winrate-kpi-row__value winrate-kpi-row__value--${payoffTone}`}>
              {stats.riskReturnRatio}
            </span>
          </div>

          <div
            className="winrate-kpi-row"
            aria-label={`Distribuição: ${stats.winRate.wins} vitórias, ${stats.winRate.breakeven || 0} break-even, ${stats.winRate.losses} derrotas`}
          >
            <span className="winrate-kpi-row__label">Amostra</span>
            <span className="winrate-kpi-badges">
              <span className="winrate-kpi-badge winrate-kpi-badge--win">
                {stats.winRate.wins}V
              </span>
              {(stats.winRate.breakeven || 0) > 0 && (
                <span className="winrate-kpi-badge winrate-kpi-badge--be">
                  {stats.winRate.breakeven}BE
                </span>
              )}
              <span className="winrate-kpi-badge winrate-kpi-badge--loss">
                {stats.winRate.losses}D
              </span>
            </span>
          </div>
        </div>
      </div>

      <div className="bento-card area-kpi-3 dd-card" data-dd-tone={ddTone} title={ddMetaTooltip}>
        <div className="bento-card-header dd-card__header">
          <span className="bento-card-title dd-card__title" style={{ width: '100%' }}>Drawdown Máximo</span>
        </div>

        <div className="winrate-kpi-core dd-card__core">
          <div className="winrate-kpi-value dd-card__value bento-card-value--risk">
            <span className="winrate-kpi-value__num dd-card__value-amount">
              {formatCurrency(-stats.maxDrawdown.value)}
            </span>
            {ddDelta ? <CompareBadge delta={ddDelta} hint={compareHint} /> : null}
          </div>
        </div>

        <DrawdownMeta
          maxDrawdown={stats.maxDrawdown}
          tooltip={maxDrawdownRecoveryTooltip(stats.maxDrawdown)}
        />
      </div>
    </div>
  )
}

StatsKPICards.propTypes = {
  stats: PropTypes.shape({
    netResult: PropTypes.number,
    totalGains: PropTypes.number,
    totalLosses: PropTypes.number,
    winRate: PropTypes.shape({
      percentage: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      wins: PropTypes.number,
      losses: PropTypes.number,
      total: PropTypes.number
    }),
    maxDrawdown: PropTypes.shape({
      value: PropTypes.number,
      percentage: PropTypes.number,
      peak: PropTypes.number,
      peakDate: PropTypes.string,
      valleyDate: PropTypes.string,
      recoveryDate: PropTypes.string,
      recoveryDays: PropTypes.number,
      daysSinceValley: PropTypes.number,
      currentDrawdown: PropTypes.number,
      currentDrawdownPct: PropTypes.number,
      inDrawdown: PropTypes.bool
    }),
    riskReturnRatio: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  }).isRequired,
  periodDeltas: PropTypes.shape({
    today: PropTypes.shape({
      pnl: PropTypes.number,
      trades: PropTypes.number,
      prevPnl: PropTypes.number,
      prevTrades: PropTypes.number
    }),
    d7: PropTypes.shape({
      pnl: PropTypes.number,
      trades: PropTypes.number,
      prevPnl: PropTypes.number,
      prevTrades: PropTypes.number
    }),
    d30: PropTypes.shape({
      pnl: PropTypes.number,
      trades: PropTypes.number,
      prevPnl: PropTypes.number,
      prevTrades: PropTypes.number
    }),
    sparkline: PropTypes.arrayOf(PropTypes.number)
  }),
  previousStats: PropTypes.shape({
    totalTrades: PropTypes.number,
    netResult: PropTypes.number,
    winRate: PropTypes.shape({
      percentage: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
    }),
    maxDrawdown: PropTypes.shape({
      percentage: PropTypes.number,
      value: PropTypes.number
    }),
    rangeLabel: PropTypes.string,
    isEmpty: PropTypes.bool
  })
}

export default StatsKPICards
