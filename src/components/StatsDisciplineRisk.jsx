import PropTypes from 'prop-types'
import { TrendingDown } from 'lucide-react'
import { matrixTooltip, MATRIX_TOOLTIPS } from '../utils/performanceTooltips'
import { getDisciplineTone, getRiskOfRuinTone } from '../utils/indicatorTones'
import {
  MAX_MISSING_OPTIONAL_DATA,
  meetsCoverage,
  missingCount,
  coverageBlockedMessage
} from '../utils/stats/dataCoverage'
import StatsDailyRiskChip from './StatsDailyRiskChip'
import './StatsDisciplineRisk.css'

const MIN_TRADES = {
  discipline: 15,
  riskOfRuin: 50
}
const PLAN_IDEAL_PCT = 80

function sampleLockedTooltip(current, required, sampleHint) {
  const sampleLabel = sampleHint ? ` ${sampleHint}` : ''
  return `Faltam ${Math.max(0, required - current)} trade(s)${sampleLabel} para liberar (atual ${current}/${required}).`
}

function ProgressMetric({
  title,
  hint,
  unlocked,
  valueNode,
  pctFill,
  tone,
  tooltip,
  pendingLabel
}) {
  return (
    <div
      className={[
        'stats-discipline__metric',
        unlocked ? null : 'stats-discipline__metric--locked',
        tone ? `stats-discipline__metric--${tone}` : null
      ]
        .filter(Boolean)
        .join(' ')}
      title={tooltip}
    >
      <div className="stats-discipline__metric-row">
        <span className="stats-discipline__metric-title">{title}</span>
        <span className="stats-discipline__metric-value">
          {unlocked ? valueNode : pendingLabel}
        </span>
      </div>

      <div className="stats-discipline__bar" aria-hidden>
        <div
          className="stats-discipline__bar-fill"
          style={{ width: `${Math.max(0, Math.min(100, Number(pctFill) || 0))}%` }}
        />
      </div>

      {hint ? (
        <p className="stats-discipline__hint">
          <TrendingDown size={12} aria-hidden />
          <span>{hint}</span>
        </p>
      ) : null}
    </div>
  )
}

ProgressMetric.propTypes = {
  title: PropTypes.string.isRequired,
  hint: PropTypes.string,
  unlocked: PropTypes.bool.isRequired,
  valueNode: PropTypes.node,
  pctFill: PropTypes.number,
  tone: PropTypes.string,
  tooltip: PropTypes.string,
  pendingLabel: PropTypes.node
}

/**
 * Card Disciplina & Risco — aderência, risco de ruína e limite diário.
 */
function StatsDisciplineRisk({ stats, trades, accountCapital }) {
  if (!stats) return null

  const coverage = stats.dataCoverage
  const rValid = stats.totalValidRTrades ?? stats.expectancyR?.tradesAnalisados ?? 0
  const hasPlanData = Boolean(stats.planAdherence?.hasData)

  const disciplineSample = hasPlanData
    ? stats.planAdherence.totalWithData ?? 0
    : rValid
  const disciplineCoverageKey = hasPlanData ? 'plan' : 'stop'
  const disciplineSampleOk = disciplineSample >= MIN_TRADES.discipline
  const disciplineCoverageOk = meetsCoverage(coverage, disciplineCoverageKey)
  const disciplineUnlocked = disciplineSampleOk && disciplineCoverageOk
  const disciplineValue = hasPlanData
    ? Number(stats.planAdherence.percentage) || 0
    : Number(stats.riskIntegrity?.percentage) || 0
  const disciplineTone = getDisciplineTone(disciplineValue)
  const disciplineMissing = missingCount(coverage, disciplineCoverageKey)
  const disciplinePending = !disciplineSampleOk
    ? `${disciplineSample}/${MIN_TRADES.discipline}`
    : `${disciplineMissing}/${MAX_MISSING_OPTIONAL_DATA}`
  const disciplineTooltip = disciplineUnlocked
    ? hasPlanData
      ? matrixTooltip(MATRIX_TOOLTIPS.planAdherence)
      : matrixTooltip(MATRIX_TOOLTIPS.stopDiscipline)
    : !disciplineSampleOk
      ? sampleLockedTooltip(
          disciplineSample,
          MIN_TRADES.discipline,
          hasPlanData ? 'com dado de plano' : 'com stop preenchido (R válido)'
        )
      : coverageBlockedMessage(coverage, disciplineCoverageKey, 'esta métrica')

  const disciplineHint = !disciplineUnlocked
    ? null
    : hasPlanData
      ? disciplineValue >= PLAN_IDEAL_PCT
        ? `No ideal (${PLAN_IDEAL_PCT}%+)`
        : `Abaixo do ideal (${PLAN_IDEAL_PCT}%+)`
      : 'Integridade de stop (fallback)'

  const rorSampleOk = rValid >= MIN_TRADES.riskOfRuin
  const rorCoverageOk = meetsCoverage(coverage, 'stop')
  const rorUnlocked = rorSampleOk && rorCoverageOk
  const rorPct = Number(stats.riskOfRuin?.percentage)
  const rorTone = rorUnlocked ? getRiskOfRuinTone(rorPct) : 'poor'
  const rorMissing = missingCount(coverage, 'stop')
  const rorPendingNode = !rorSampleOk ? (
    <>
      <span className="stats-discipline__metric-value-strong">{rValid}</span>
      <span className="stats-discipline__metric-value-muted">/{MIN_TRADES.riskOfRuin}</span>
    </>
  ) : (
    `${rorMissing}/${MAX_MISSING_OPTIONAL_DATA}`
  )
  const rorTooltip = rorUnlocked
    ? matrixTooltip(MATRIX_TOOLTIPS.riskOfRuin)
    : !rorSampleOk
      ? sampleLockedTooltip(rValid, MIN_TRADES.riskOfRuin, 'com R válido')
      : coverageBlockedMessage(coverage, 'stop', 'esta métrica')

  const rorBarFill = rorUnlocked
    ? Number.isFinite(rorPct)
      ? Math.min(100, rorPct * 4)
      : 0
    : !rorSampleOk
      ? Math.min(100, (rValid / MIN_TRADES.riskOfRuin) * 100)
      : 0

  const rorHint = rorUnlocked
    ? Number.isFinite(rorPct)
      ? rorPct > 5
        ? 'Série de perdas limite estourada em breve'
        : 'Dentro de faixa aceitável'
      : null
    : !rorSampleOk
      ? 'Coletando amostra com R válido'
      : null

  const rorValueNode = Number.isFinite(rorPct) ? `${rorPct.toFixed(1)}%` : '—'

  return (
    <div className="bento-card stats-discipline">
      <div className="bento-card-header">
        <span className="bento-card-title">Disciplina &amp; Risco</span>
      </div>

      <div className="stats-discipline__stack">
        <ProgressMetric
          title={hasPlanData ? 'Aderência ao Plano' : 'Disciplina'}
          hint={disciplineHint}
          unlocked={disciplineUnlocked}
          valueNode={`${Number.isFinite(disciplineValue) ? disciplineValue.toFixed(1) : '—'}%`}
          pctFill={disciplineUnlocked ? disciplineValue : Math.min(100, (disciplineSample / MIN_TRADES.discipline) * 100)}
          tone={disciplineUnlocked ? disciplineTone : 'caution'}
          tooltip={disciplineTooltip}
          pendingLabel={disciplinePending}
        />

        <ProgressMetric
          title="Risco de Ruína"
          hint={rorHint}
          unlocked={rorUnlocked}
          valueNode={rorValueNode}
          pctFill={rorBarFill}
          tone={rorTone}
          tooltip={rorTooltip}
          pendingLabel={rorPendingNode}
        />

        <div className="stats-discipline__daily">
          <StatsDailyRiskChip trades={trades} accountCapital={accountCapital} />
        </div>
      </div>
    </div>
  )
}

StatsDisciplineRisk.propTypes = {
  stats: PropTypes.shape({
    totalValidRTrades: PropTypes.number,
    dataCoverage: PropTypes.object,
    planAdherence: PropTypes.shape({
      hasData: PropTypes.bool,
      percentage: PropTypes.number,
      totalWithData: PropTypes.number
    }),
    riskIntegrity: PropTypes.shape({ percentage: PropTypes.number }),
    riskOfRuin: PropTypes.shape({ percentage: PropTypes.number }),
    expectancyR: PropTypes.shape({ tradesAnalisados: PropTypes.number })
  }),
  trades: PropTypes.array,
  accountCapital: PropTypes.number
}

export default StatsDisciplineRisk
