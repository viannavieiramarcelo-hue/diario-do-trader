import PropTypes from 'prop-types'
import { TrendingDown, TrendingUp } from 'lucide-react'
import { formatCurrency } from '../utils/math/index'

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

function CompareBadge({ delta, hint }) {
  if (!delta) return null
  return (
    <span
      className={`bento-kpi-compare bento-kpi-compare--${delta.tone}`}
      title={hint || 'Comparação com o período do mesmo tamanho imediatamente anterior.'}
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

/** Taxa em % + barra horizontal; compare opcional. Expectativa em R fica na Matriz de Performance. */
function WinRateProgressBar({ percentage, displayLabel, compareSlot }) {
  const pct = Math.min(100, Math.max(0, Number(percentage) || 0))
  const tone = winRateProgressTone(pct)

  return (
    <div
      className={`winrate-kpi-progress winrate-kpi-progress--${tone}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Taxa de acerto ${displayLabel}`}
    >
      <div className="winrate-kpi-progress__meta">
        <span className="winrate-kpi-progress__pct">{displayLabel}</span>
        {compareSlot ? (
          <div className="winrate-kpi-delta winrate-kpi-delta--inline">{compareSlot}</div>
        ) : null}
      </div>
      <div className="winrate-kpi-progress__track">
        <div className="winrate-kpi-progress__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

WinRateProgressBar.propTypes = {
  percentage: PropTypes.number.isRequired,
  displayLabel: PropTypes.string.isRequired,
  compareSlot: PropTypes.node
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
    Number.isFinite(payoffNum) && payoffNum >= 1 ? 'ok' : Number.isFinite(payoffNum) ? 'low' : 'neutral'

  const winRatePct = Number(stats.winRate.percentage) || 0

  return (
    <div className="stats-kpi-row">
      <div
        className="bento-card area-kpi-1 hero-kpi-card"
        data-kpi-net={netTint}
        title="Soma de todos os resultados líquidos no recorte aplicado (Bruto − Custos Operacionais − IRRF)."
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
        title={
          stats.winRate.percentage < 40
            ? 'Porcentagem de trades onde o resultado líquido foi maior que zero.\n\n💡 Dica: Sua taxa exige um Payoff altíssimo (> 2.0) para compensar.'
            : stats.winRate.percentage > 60
              ? 'Porcentagem de trades onde o resultado líquido foi maior que zero.\n\n💡 Dica: Alta precisão. Você pode se dar ao luxo de um Payoff menor.'
              : 'Porcentagem de trades onde o resultado líquido foi maior que zero.'
        }
      >
        <div className="bento-card-header winrate-kpi-card__header">
          <span className="bento-card-title">Taxa de Acerto</span>
        </div>

        <div className="winrate-kpi-body">
          <div className="winrate-kpi-main">
            <WinRateProgressBar
              percentage={winRatePct}
              displayLabel={`${stats.winRate.percentage}%`}
              compareSlot={
                winRateDelta ? <CompareBadge delta={winRateDelta} hint={compareHint} /> : null
              }
            />
          </div>

          <div
            className="winrate-kpi-metrics"
            title={`Payoff médio = ganho médio ÷ perda média. Distribuição: ${stats.winRate.wins} vitórias e ${stats.winRate.losses} derrotas entre trades decisivos no recorte.`}
          >
            <span className="winrate-kpi-metrics__label winrate-kpi-metrics__payoff-label">
              Payoff médio
            </span>

            <div className="winrate-kpi-metrics__rule" aria-hidden />

            <div className="winrate-kpi-metrics__dist-head">
              <span className="winrate-kpi-metrics__label winrate-kpi-metrics__dist-label">
                Distribuição
              </span>
              {stats.winRate.total > 0 ? (
                <span
                  className="winrate-kpi-metrics__badge"
                  title={`${stats.winRate.total} trade(s) fechados com resultado`}
                >
                  {stats.winRate.total}T
                </span>
              ) : (
                <span className="winrate-kpi-metrics__badge-slot" aria-hidden />
              )}
            </div>

            <div className="winrate-kpi-metrics__hero">
              <span
                className={`winrate-kpi-metrics__payoff-num winrate-kpi-metrics__payoff-num--${payoffTone}`}
              >
                {stats.riskReturnRatio}
              </span>
              <span className="winrate-kpi-metrics__unit">R:R</span>
            </div>

            <div
              className="winrate-kpi-metrics__chips winrate-kpi-dist-chips"
              aria-label="Vitórias e derrotas"
            >
              <span className="winrate-kpi-glass-chip winrate-kpi-glass-chip--up">
                <TrendingUp
                  size={14}
                  strokeWidth={2.25}
                  className="winrate-kpi-glass-chip__icon"
                  aria-hidden
                />
                <span>{stats.winRate.wins}V</span>
              </span>
              <span className="winrate-kpi-glass-chip winrate-kpi-glass-chip--down">
                <TrendingDown
                  size={14}
                  strokeWidth={2.25}
                  className="winrate-kpi-glass-chip__icon"
                  aria-hidden
                />
                <span>{stats.winRate.losses}D</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      <div
        className="bento-card area-kpi-3 dd-card"
        title={
          stats.maxDrawdown.percentage > 30
            ? 'A maior queda percentual registrada entre um topo de saldo (pico) e um fundo subsequente.\n\n💡 Dica: Crítico. Sua estratégia é muito volátil para o tamanho da conta.'
            : stats.maxDrawdown.percentage <= 10
              ? 'A maior queda percentual registrada entre um topo de saldo (pico) e um fundo subsequente.\n\n💡 Dica: Gestão de risco conservadora e segura.'
              : 'A maior queda percentual registrada entre um topo de saldo (pico) e um fundo subsequente.'
        }
      >
        <div className="bento-card-header">
          <span className="bento-card-title">Drawdown Máximo</span>
          {stats.maxDrawdown.percentage > 0 ? (
            <span className="dd-card__pct">
              <span className="dd-card__pct-num">−{stats.maxDrawdown.percentage}%</span>
              <span className="dd-card__pct-sub">do pico</span>
            </span>
          ) : null}
        </div>
        <div className="bento-card-value bento-card-value--risk">
          {formatCurrency(-stats.maxDrawdown.value)}
          {ddDelta && <CompareBadge delta={ddDelta} hint={compareHint} />}
        </div>

        {stats.maxDrawdown.peakDate || stats.maxDrawdown.valleyDate ? (
          <div className="dd-card__row">
            <span className="dd-card__row-label">Pico → Vale</span>
            <span className="dd-card__row-value">
              {formatShortDate(stats.maxDrawdown.peakDate) || '—'}
              <span className="dd-card__arrow" aria-hidden>
                →
              </span>
              {formatShortDate(stats.maxDrawdown.valleyDate) || '—'}
            </span>
          </div>
        ) : null}

        <div className="dd-card__row">
          <span className="dd-card__row-label">Recuperação</span>
          <span
            className={`dd-card__row-value ${stats.maxDrawdown.inDrawdown ? 'dd-card__row-value--alert' : 'dd-card__row-value--ok'}`}
          >
            {stats.maxDrawdown.inDrawdown
              ? stats.maxDrawdown.daysSinceValley != null
                ? `Em curso · D+${stats.maxDrawdown.daysSinceValley}`
                : 'Em curso'
              : stats.maxDrawdown.recoveryDays != null
                ? `${stats.maxDrawdown.recoveryDays} dia${stats.maxDrawdown.recoveryDays === 1 ? '' : 's'}`
                : stats.maxDrawdown.value === 0
                  ? 'Sem DD registrado'
                  : 'Recuperado'}
          </span>
        </div>

        {stats.maxDrawdown.inDrawdown && stats.maxDrawdown.currentDrawdown > 0 ? (
          <div className="dd-card__row">
            <span className="dd-card__row-label">DD atual</span>
            <span className="dd-card__row-value dd-card__row-value--alert">
              −{formatCurrency(stats.maxDrawdown.currentDrawdown).replace(/^-/, '')} ·{' '}
              {stats.maxDrawdown.currentDrawdownPct}%
            </span>
          </div>
        ) : null}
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
