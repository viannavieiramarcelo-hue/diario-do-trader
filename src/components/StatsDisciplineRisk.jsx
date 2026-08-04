import PropTypes from 'prop-types'
import { TrendingDown } from 'lucide-react'
import { matrixTooltip, MATRIX_TOOLTIPS } from '../utils/performanceTooltips'
import { getDisciplineTone, getRiskOfRuinTone } from '../utils/indicatorTones'
import { evaluateCoverage } from '../utils/stats/dataCoverage'
import StatsDailyRiskChip from './StatsDailyRiskChip'
import StatsCoveragePaused from './StatsCoveragePaused'
import './StatsDisciplineRisk.css'

const MIN_TRADES = {
  discipline: 15,
  riskOfRuin: 50
}
const PLAN_IDEAL_PCT = 80

function ProgressMetric({ title, hint, unlocked, valueNode, pctFill, tone, tooltip, lockNode }) {
  return (
    <div
      className={[
        'stats-discipline__metric',
        unlocked ? null : 'stats-discipline__metric--locked',
        tone ? `stats-discipline__metric--${tone}` : null
      ]
        .filter(Boolean)
        .join(' ')}
      title={tooltip || undefined}
    >
      <div className="stats-discipline__metric-row">
        <span className="stats-discipline__metric-title">{title}</span>
        {unlocked ? (
          <span className="stats-discipline__metric-value">{valueNode}</span>
        ) : (
          <div className="stats-discipline__lock">{lockNode}</div>
        )}
      </div>

      <div className="stats-discipline__bar" aria-hidden>
        <div
          className="stats-discipline__bar-fill"
          style={{ width: `${Math.max(0, Math.min(100, Number(pctFill) || 0))}%` }}
        />
      </div>

      {unlocked && hint ? (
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
  lockNode: PropTypes.node
}

/**
 * Card Disciplina & Risco — aderência, risco de ruína e limite diário.
 */
function StatsDisciplineRisk({ stats, trades, accountCapital }) {
  if (!stats) return null

  const coverage = stats.dataCoverage
  const rValid = stats.totalValidRTrades ?? stats.expectancyR?.tradesAnalisados ?? 0
  const hasPlanData = Boolean(stats.planAdherence?.hasData)

  const disciplineSample = hasPlanData ? stats.planAdherence.totalWithData ?? 0 : rValid
  const disciplineCoverageKey = hasPlanData ? 'plan' : 'stop'
  const disciplineSampleOk = disciplineSample >= MIN_TRADES.discipline
  const disciplineGate = evaluateCoverage(
    coverage,
    disciplineCoverageKey,
    hasPlanData ? 'a Aderência ao Plano' : 'a Disciplina'
  )
  const disciplineUnlocked = disciplineSampleOk && disciplineGate.ok
  const disciplineValue = hasPlanData
    ? Number(stats.planAdherence.percentage) || 0
    : Number(stats.riskIntegrity?.percentage) || 0
  const disciplineTone = getDisciplineTone(disciplineValue)

  const disciplineHint = !disciplineUnlocked
    ? null
    : hasPlanData
      ? disciplineValue >= PLAN_IDEAL_PCT
        ? `No ideal (${PLAN_IDEAL_PCT}%+)`
        : `Abaixo do ideal (${PLAN_IDEAL_PCT}%+)`
      : 'Integridade de stop (fallback)'

  const rorSampleOk = rValid >= MIN_TRADES.riskOfRuin
  const rorGate = evaluateCoverage(coverage, 'stop', 'o Risco de Ruína')
  const rorUnlocked = rorSampleOk && rorGate.ok
  const rorPct = Number(stats.riskOfRuin?.percentage)
  const rorTone = rorUnlocked ? getRiskOfRuinTone(rorPct) : 'poor'

  const rorBarFill = rorUnlocked
    ? Number.isFinite(rorPct)
      ? Math.min(100, rorPct * 4)
      : 0
    : Math.min(100, (rValid / MIN_TRADES.riskOfRuin) * 100)

  const rorHint = rorUnlocked
    ? Number.isFinite(rorPct)
      ? rorPct > 5
        ? 'Série de perdas limite estourada em breve'
        : 'Dentro de faixa aceitável'
      : null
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
          tone={disciplineUnlocked ? disciplineTone : 'caution'}
          tooltip={
            disciplineUnlocked
              ? hasPlanData
                ? matrixTooltip(MATRIX_TOOLTIPS.planAdherence)
                : matrixTooltip(MATRIX_TOOLTIPS.stopDiscipline)
              : !disciplineSampleOk
                ? `Faltam ${Math.max(0, MIN_TRADES.discipline - disciplineSample)} trades (atual ${disciplineSample} de ${MIN_TRADES.discipline}).`
                : disciplineGate.reason
          }
          pctFill={
            disciplineUnlocked
              ? disciplineValue
              : Math.min(100, (disciplineSample / MIN_TRADES.discipline) * 100)
          }
          lockNode={
            !disciplineSampleOk ? (
              <StatsCoveragePaused
                variant="row"
                samplePending={{
                  reason: hasPlanData
                    ? 'Aderência ao plano precisa de mais trades com o campo preenchido.'
                    : 'Disciplina precisa de mais trades com stop (R válido).',
                  progressLabel: `${disciplineSample} de ${MIN_TRADES.discipline}`
                }}
              />
            ) : (
              <StatsCoveragePaused variant="row" unit="%" evaluation={disciplineGate} />
            )
          }
        />

        <ProgressMetric
          title="Risco de Ruína"
          hint={rorHint}
          unlocked={rorUnlocked}
          valueNode={rorValueNode}
          pctFill={rorBarFill}
          tone={rorTone}
          tooltip={
            rorUnlocked
              ? matrixTooltip(MATRIX_TOOLTIPS.riskOfRuin)
              : !rorSampleOk
                ? `Faltam ${Math.max(0, MIN_TRADES.riskOfRuin - rValid)} trades com R válido (atual ${rValid} de ${MIN_TRADES.riskOfRuin}).`
                : rorGate.reason
          }
          lockNode={
            !rorSampleOk ? (
              <StatsCoveragePaused
                variant="row"
                samplePending={{
                  reason: 'Ruína exige série maior com R válido para ser estatisticamente útil.',
                  progressLabel: `${rValid} de ${MIN_TRADES.riskOfRuin}`
                }}
              />
            ) : (
              <StatsCoveragePaused variant="row" unit="%" evaluation={rorGate} />
            )
          }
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
