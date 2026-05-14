import PropTypes from 'prop-types'
import { formatCurrency } from '../utils/math/index'

/**
 * Δ vs período anterior — calcula tom + texto compacto para um valor numérico.
 * Para valores ausentes ou anteriores zerados, devolve `null` (não renderiza).
 */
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

  // Default: ponto percentual absoluto (para win rates, etc.)
  return { text: `${sign}${Math.abs(diff).toFixed(1)}${options.suffix ?? 'pp'}`, tone }
}

/**
 * Pequena pílula de comparação vs período anterior — mostrada abaixo do valor
 * principal de cada KPI quando o toggle "vs anterior" está ligado.
 */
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

/**
 * Mini-chip de delta de período (Hoje / 7d / 30d) usado no Hero KPI.
 * Mostra valor em R$ com seta direcional e Δ% vs período anterior do mesmo tamanho.
 */
function PeriodDeltaChip({ label, periodLabel, pnl, trades, prevPnl, prevTrades }) {
  const isZero = pnl === 0 && trades === 0
  const tone = pnl > 0 ? 'positive' : pnl < 0 ? 'negative' : 'neutral'
  const sign = pnl > 0 ? '+' : pnl < 0 ? '−' : ''
  const arrow = pnl > 0 ? '▲' : pnl < 0 ? '▼' : '•'

  // Δ vs período anterior: usa diferença absoluta quando o anterior é zero,
  // % relativa quando ambos são não-nulos.
  let deltaTone = 'neutral'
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
    deltaTone = diff > 0 ? 'positive' : diff < 0 ? 'negative' : 'neutral'
  }

  const tooltip = isZero
    ? `${label}: sem trades fechados neste recorte.`
    : `${label}: ${trades} trade(s), P&L líquido ${sign}${formatCurrency(Math.abs(pnl))}.${
        prevTrades > 0 || prevPnl !== 0
          ? `\nPeríodo anterior: ${prevTrades} trade(s), ${prevPnl >= 0 ? '+' : '−'}${formatCurrency(Math.abs(prevPnl))}.`
          : '\nPeríodo anterior: sem trades.'
      }`

  return (
    <div className={`hero-kpi-chip hero-kpi-chip--${tone}`} title={tooltip} aria-label={tooltip}>
      <span className="hero-kpi-chip__label">{label}</span>
      <span className="hero-kpi-chip__value">
        <span className="hero-kpi-chip__arrow" aria-hidden>
          {arrow}
        </span>
        {isZero ? '—' : `${sign}${formatCurrency(Math.abs(pnl))}`}
      </span>
      {deltaText && (
        <span className={`hero-kpi-chip__delta hero-kpi-chip__delta--${deltaTone}`}>
          {deltaText}
        </span>
      )}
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

/**
 * Sparkline SVG inline (30 pontos), 0 dependências externas.
 * Pinta verde acima de zero e vermelho abaixo, com baseline em zero.
 */
function Sparkline30d({ data }) {
  if (!data || data.length === 0) return null
  const width = 100
  const height = 24
  const padding = 1

  const min = Math.min(0, ...data)
  const max = Math.max(0, ...data)
  const range = max - min || 1

  const xStep = (width - padding * 2) / (data.length - 1 || 1)
  const yScale = (v) => height - padding - ((v - min) / range) * (height - padding * 2)
  const zeroY = yScale(0)

  const points = data.map((v, i) => `${padding + i * xStep},${yScale(v)}`).join(' ')
  const last = data[data.length - 1] || 0
  const lastX = padding + (data.length - 1) * xStep
  const lastY = yScale(last)
  const stroke = last >= 0 ? 'var(--cor-success)' : 'var(--cor-danger)'

  return (
    <svg
      className="hero-kpi-sparkline"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
      role="presentation"
    >
      <line
        x1={padding}
        x2={width - padding}
        y1={zeroY}
        y2={zeroY}
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 2"
        opacity="0.4"
      />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
      />
      <circle cx={lastX} cy={lastY} r="1.6" fill={stroke} />
    </svg>
  )
}

Sparkline30d.propTypes = {
  data: PropTypes.arrayOf(PropTypes.number)
}

function StatsKPICards({ stats, periodDeltas, previousStats }) {
  if (!stats) return null

  const netTint = stats.netResult > 0 ? 'positive' : stats.netResult < 0 ? 'negative' : 'neutral'

  // Proporção visual da barra empilhada (ganhos × perdas absolutos)
  const totalGains = Math.max(0, stats.totalGains || 0)
  const totalLossesAbs = Math.abs(stats.totalLosses || 0)
  const totalAbs = totalGains + totalLossesAbs
  const gainsPct = totalAbs > 0 ? Math.round((totalGains / totalAbs) * 100) : 50
  const lossesPct = totalAbs > 0 ? 100 - gainsPct : 50

  const deltas = periodDeltas || {
    today: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
    d7: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
    d30: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
    sparkline: []
  }

  // P2.2 — deltas vs período anterior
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

  return (
    <div className="stats-kpi-row">
      {/* 1. Resultado Líquido — Hero KPI */}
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

        {/* Barra empilhada ganhos × perdas */}
        <div className="hero-kpi-stack" aria-hidden>
          <div
            className="hero-kpi-stack__seg hero-kpi-stack__seg--gains"
            style={{ width: `${gainsPct}%` }}
          />
          <div
            className="hero-kpi-stack__seg hero-kpi-stack__seg--losses"
            style={{ width: `${lossesPct}%` }}
          />
        </div>
        <div className="hero-kpi-stack__legend">
          <span className="hero-kpi-stack__legend-item hero-kpi-stack__legend-item--gains">
            +{formatCurrency(totalGains)}
          </span>
          <span className="hero-kpi-stack__legend-item hero-kpi-stack__legend-item--losses">
            −{formatCurrency(totalLossesAbs)}
          </span>
        </div>

        {/* Sparkline 30d sobre o baseline zero */}
        {deltas.sparkline && deltas.sparkline.length > 0 && (
          <div
            className="hero-kpi-sparkline-row"
            title={`P&L diário acumulado dos últimos 30 dias.\nFinal: ${
              deltas.sparkline[deltas.sparkline.length - 1] >= 0 ? '+' : '−'
            }${formatCurrency(Math.abs(deltas.sparkline[deltas.sparkline.length - 1] || 0))}.`}
          >
            <span className="hero-kpi-sparkline__label">30d</span>
            <Sparkline30d data={deltas.sparkline} />
          </div>
        )}

        {/* Chips Hoje / 7d / 30d com Δ vs período anterior */}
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

      {/* 2. Taxa de Acerto */}
      <div
        className="bento-card area-kpi-2"
        title={
          stats.winRate.percentage < 40
            ? 'Porcentagem de trades onde o resultado líquido foi maior que zero.\n\n💡 Dica: Sua taxa exige um Payoff altíssimo (> 2.0) para compensar.'
            : stats.winRate.percentage > 60
              ? 'Porcentagem de trades onde o resultado líquido foi maior que zero.\n\n💡 Dica: Alta precisão. Você pode se dar ao luxo de um Payoff menor.'
              : 'Porcentagem de trades onde o resultado líquido foi maior que zero.'
        }
      >
        <div className="bento-card-header">
          <span className="bento-card-title">Taxa de Acerto</span>
        </div>
        <div className="winrate-progress-container">
          <div className="winrate-bar-row">
            <div className="winrate-progress-bar">
              <div
                className="winrate-progress-fill"
                style={{ width: `${stats.winRate.percentage}%` }}
              />
            </div>
            <span className="winrate-percentage">
              {stats.winRate.percentage}%
              {winRateDelta && <CompareBadge delta={winRateDelta} hint={compareHint} />}
            </span>
          </div>
          <div className="winrate-stats-footer">
            <span className="winrate-stat-item gains">
              <span className="winrate-stat-icon">✓</span>
              {stats.winRate.wins} ganhos
            </span>
            <span className="winrate-stat-item losses">
              <span className="winrate-stat-icon">✗</span>
              {stats.winRate.losses} perdas
            </span>
            <span className="winrate-stat-item payoff">
              <span className="winrate-stat-icon">⚖</span>
              {stats.riskReturnRatio} payoff
            </span>
          </div>
        </div>
      </div>

      {/* 3. Drawdown Máximo enriquecido (P1.3) */}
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
              −{stats.maxDrawdown.percentage}% <span className="dd-card__pct-sub">do pico</span>
            </span>
          ) : null}
        </div>
        <div className="bento-card-value bento-card-value--risk">
          {formatCurrency(-stats.maxDrawdown.value)}
          {ddDelta && <CompareBadge delta={ddDelta} hint={compareHint} />}
        </div>

        {/* Linha 1 — Pico → Vale */}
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

        {/* Linha 2 — Recuperação */}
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

        {/* Linha 3 — DD atual (apenas se diferente de zero) */}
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
      losses: PropTypes.number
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
