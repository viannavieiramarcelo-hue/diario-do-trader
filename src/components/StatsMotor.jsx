import PropTypes from 'prop-types'
import { Clock3, DollarSign } from 'lucide-react'
import { matrixTooltip, MATRIX_TOOLTIPS, KPI_TOOLTIPS } from '../utils/performanceTooltips'
import {
  getProfitFactorTone,
  getExpectancyTone,
  getIndicatorsSystemHealth
} from '../utils/indicatorTones'
import {
  MAX_MISSING_OPTIONAL_DATA,
  meetsCoverage,
  missingCount,
  coverageBlockedMessage
} from '../utils/stats/dataCoverage'
import './StatsMotor.css'

const MIN_TRADES = {
  profitFactor: 20,
  expectancy: 20
}

function formatWinRate(percentage) {
  const n = Number(percentage) || 0
  const rounded = Math.round(n * 10) / 10
  return Number.isInteger(rounded) ? String(Math.trunc(rounded)) : rounded.toFixed(1)
}

function formatPayoff(ratio) {
  const n = Number(ratio)
  if (!Number.isFinite(n) || n <= 0) return null
  return n.toFixed(2)
}

function getWinRateTone(percentage) {
  const n = Number(percentage) || 0
  if (n < 40) return 'poor'
  if (n < 45) return 'caution'
  if (n < 55) return 'good'
  return 'excellent'
}

function getPayoffTone(ratio) {
  const n = Number(ratio)
  if (!Number.isFinite(n) || n <= 0) return 'caution'
  if (n < 1) return 'poor'
  if (n < 1.5) return 'caution'
  if (n < 2) return 'good'
  return 'excellent'
}

function sampleLockedTooltip(current, required, sampleHint) {
  const sampleLabel = sampleHint ? ` ${sampleHint}` : ''
  return `Faltam ${Math.max(0, required - current)} trade(s)${sampleLabel} para liberar (atual ${current}/${required}).`
}

function MotorMetric({
  label,
  unlocked,
  value,
  suffix = '',
  tone = 'caution',
  tooltip,
  pendingLabel
}) {
  return (
    <div
      className={['stats-motor__metric', unlocked ? null : 'stats-motor__metric--locked']
        .filter(Boolean)
        .join(' ')}
      data-matrix-tone={unlocked ? tone : undefined}
      title={tooltip}
    >
      <span className="stats-motor__metric-label">{label}</span>
      {unlocked ? (
        <span className="stats-motor__metric-value">
          {value}
          {suffix ? <span className="stats-motor__metric-suffix">{suffix}</span> : null}
        </span>
      ) : (
        <span className="stats-motor__metric-pending">{pendingLabel}</span>
      )}
    </div>
  )
}

MotorMetric.propTypes = {
  label: PropTypes.string.isRequired,
  unlocked: PropTypes.bool.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  suffix: PropTypes.string,
  tone: PropTypes.string,
  tooltip: PropTypes.string,
  pendingLabel: PropTypes.string
}

/**
 * Card "O Motor (Sistema)" — Tx. Acerto, Payoff, Fator Lucro, Expect. Líq.
 * + rodapé de métricas comportamentais (estrutura; dados na Fase 6).
 */
function StatsMotor({ stats }) {
  if (!stats) return null

  const coverage = stats.dataCoverage
  const behavioral = stats.behavioralMetrics
  const closed = stats.totalClosedTrades ?? 0
  const rValid = stats.totalValidRTrades ?? stats.expectancyR?.tradesAnalisados ?? 0

  const winRatePct = Number(stats.winRate?.percentage) || 0
  const winRateDisplay = formatWinRate(winRatePct)
  const payoffDisplay = formatPayoff(stats.riskReturnRatio)

  const pfValue = stats.profitFactor?.value
  const pfUnlocked = closed >= MIN_TRADES.profitFactor
  const pfTone = getProfitFactorTone(pfValue)

  const rawNetExpectancy = Number(stats.expectancyR?.value) - Number(stats.breakevenR)
  const netExpectancy = Number.isFinite(rawNetExpectancy) ? rawNetExpectancy : null
  const expectancySampleOk = rValid >= MIN_TRADES.expectancy
  const expectancyCoverageOk = meetsCoverage(coverage, 'stop')
  const expectancyUnlocked = expectancySampleOk && expectancyCoverageOk
  const expectancyMissing = missingCount(coverage, 'stop')
  const expectancyTone = getExpectancyTone(netExpectancy)

  const expectancyLockTooltip = !expectancySampleOk
    ? sampleLockedTooltip(rValid, MIN_TRADES.expectancy, 'com R válido')
    : coverageBlockedMessage(coverage, 'stop', 'esta métrica')

  const expectancyPending = !expectancySampleOk
    ? `${rValid}/${MIN_TRADES.expectancy}`
    : `${expectancyMissing}/${MAX_MISSING_OPTIONAL_DATA}`

  const pfTooltip = matrixTooltip(
    MATRIX_TOOLTIPS.profitFactor,
    Number(pfValue) < 1
      ? 'Ação: sistema perdedor — revise antes de aumentar volume.'
      : Number(pfValue) > 1.5
        ? 'Edge saudável — pode buscar escala com disciplina.'
        : null
  )

  const activeTones = []
  if (closed > 0) activeTones.push(getWinRateTone(winRatePct))
  if (payoffDisplay) activeTones.push(getPayoffTone(stats.riskReturnRatio))
  if (pfUnlocked) activeTones.push(pfTone)
  if (expectancyUnlocked) activeTones.push(expectancyTone)
  const cardHealth = getIndicatorsSystemHealth(activeTones)

  return (
    <div className="bento-card stats-motor" data-kpi-health={cardHealth}>
      <div className="bento-card-header">
        <span className="bento-card-title">O Motor</span>
        <span className="stats-motor__badge">Sistema</span>
      </div>

      <div className="stats-motor__grid" role="group" aria-label="Indicadores do sistema">
        <MotorMetric
          label="Tx. Acerto"
          unlocked={closed > 0}
          value={winRateDisplay}
          suffix="%"
          tone={getWinRateTone(winRatePct)}
          tooltip={KPI_TOOLTIPS.winRate}
          pendingLabel="—"
        />
        <MotorMetric
          label="Payoff"
          unlocked={Boolean(payoffDisplay)}
          value={payoffDisplay}
          suffix="x"
          tone={getPayoffTone(stats.riskReturnRatio)}
          tooltip={KPI_TOOLTIPS.payoff}
          pendingLabel="—"
        />
        <MotorMetric
          label="Fator Lucro"
          unlocked={pfUnlocked}
          value={
            Number.isFinite(Number(pfValue))
              ? Number(pfValue).toFixed(2)
              : '—'
          }
          tone={pfTone}
          tooltip={
            pfUnlocked
              ? pfTooltip
              : sampleLockedTooltip(closed, MIN_TRADES.profitFactor, 'fechados')
          }
          pendingLabel={`${closed}/${MIN_TRADES.profitFactor}`}
        />
        <MotorMetric
          label="Expect. Líq."
          unlocked={expectancyUnlocked}
          value={netExpectancy != null ? netExpectancy.toFixed(2) : '—'}
          suffix="R"
          tone={expectancyTone}
          tooltip={
            expectancyUnlocked
              ? matrixTooltip(MATRIX_TOOLTIPS.expectancy)
              : expectancyLockTooltip
          }
          pendingLabel={expectancyPending}
        />
      </div>

      <div className="stats-motor__behavioral">
        <span className="stats-motor__behavioral-title">Métricas Comportamentais</span>
        <ul className="stats-motor__behavioral-list">
          <li className="stats-motor__behavioral-item">
            <span className="stats-motor__behavioral-icon stats-motor__behavioral-icon--gain">
              <Clock3 size={14} aria-hidden />
            </span>
            <span className="stats-motor__behavioral-label">Duração Gain</span>
            <span
              className={[
                'stats-motor__behavioral-value',
                behavioral?.durationGainLabel ? null : 'stats-motor__behavioral-value--pending'
              ]
                .filter(Boolean)
                .join(' ')}
              title={
                behavioral?.durationGainSample
                  ? `Média em ${behavioral.durationGainSample} trades vencedores`
                  : 'Sem trades vencedores com entrada e saída'
              }
            >
              {behavioral?.durationGainLabel || '—'}
            </span>
          </li>
          <li className="stats-motor__behavioral-item">
            <span className="stats-motor__behavioral-icon stats-motor__behavioral-icon--loss">
              <Clock3 size={14} aria-hidden />
            </span>
            <span className="stats-motor__behavioral-label">Duração Loss</span>
            <span
              className={[
                'stats-motor__behavioral-value',
                'stats-motor__behavioral-value--loss',
                behavioral?.durationLossLabel ? null : 'stats-motor__behavioral-value--pending'
              ]
                .filter(Boolean)
                .join(' ')}
              title={
                behavioral?.durationLossSample
                  ? `Média em ${behavioral.durationLossSample} trades perdedores`
                  : 'Sem trades perdedores com entrada e saída'
              }
            >
              {behavioral?.durationLossLabel || '—'}
            </span>
          </li>
          <li className="stats-motor__behavioral-item">
            <span className="stats-motor__behavioral-icon stats-motor__behavioral-icon--cost">
              <DollarSign size={14} aria-hidden />
            </span>
            <span className="stats-motor__behavioral-label">Fator Custo B3</span>
            <span
              className={[
                'stats-motor__behavioral-value',
                'stats-motor__behavioral-value--cost',
                behavioral?.costFactorPct != null
                  ? null
                  : 'stats-motor__behavioral-value--pending'
              ]
                .filter(Boolean)
                .join(' ')}
              title="Custos operacionais ÷ |resultado bruto| nos trades fechados"
            >
              {behavioral?.costFactorPct != null ? `${behavioral.costFactorPct}%` : '—'}
            </span>
          </li>
        </ul>
      </div>
    </div>
  )
}

StatsMotor.propTypes = {
  stats: PropTypes.shape({
    totalClosedTrades: PropTypes.number,
    totalValidRTrades: PropTypes.number,
    dataCoverage: PropTypes.object,
    winRate: PropTypes.shape({
      percentage: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
    }),
    riskReturnRatio: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    profitFactor: PropTypes.shape({ value: PropTypes.number }),
    expectancyR: PropTypes.shape({
      value: PropTypes.number,
      tradesAnalisados: PropTypes.number
    }),
    breakevenR: PropTypes.number,
    behavioralMetrics: PropTypes.shape({
      durationGainLabel: PropTypes.string,
      durationLossLabel: PropTypes.string,
      durationGainSample: PropTypes.number,
      durationLossSample: PropTypes.number,
      costFactorPct: PropTypes.number
    })
  })
}

export default StatsMotor
