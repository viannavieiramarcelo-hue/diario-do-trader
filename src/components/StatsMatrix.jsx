import PropTypes from 'prop-types'
import { matrixTooltip, MATRIX_TOOLTIPS } from '../utils/performanceTooltips'
import {
  getProfitFactorTone,
  getExpectancyTone,
  getDisciplineTone,
  getRiskOfRuinTone
} from '../utils/indicatorTones'
import {
  MAX_MISSING_OPTIONAL_DATA,
  meetsCoverage,
  missingCount,
  coverageBlockedMessage
} from '../utils/stats/dataCoverage'

/**
 * Pré-visualização UX — altere para `true` para ver o card com as 4 métricas liberadas.
 * Mantenha `false` antes de commitar.
 */
const PREVIEW_ALL_INDICATORS_UNLOCKED = false

const PREVIEW_INDICATOR_DEMO = {
  profitFactor: 1.85,
  disciplinePct: 78,
  netExpectancyR: 0.34,
  riskOfRuinPct: 3.2,
  hasPlanData: true
}

const MIN_TRADES_PER_INDICATOR = {
  profitFactor: 20,
  expectancy: 20,
  discipline: 15,
  riskOfRuin: 50
}

const SAMPLE_HINT_BY_INDICATOR = {
  profitFactor: 'fechados',
  expectancy: 'com R válido',
  discipline: 'com dado de plano',
  disciplineFallback: 'com stop preenchido (R válido)',
  riskOfRuin: 'com R válido'
}

function getMatrixSampleCount(stats, indicatorKey) {
  const closed = stats.totalClosedTrades ?? 0
  const rValid = stats.totalValidRTrades ?? stats.expectancyR?.tradesAnalisados ?? 0

  switch (indicatorKey) {
    case 'profitFactor':
      return closed
    case 'expectancy':
    case 'riskOfRuin':
      return rValid
    case 'discipline':
      // Sem dado de plano, o fallback é a integridade de stop (riskIntegrity),
      // que só faz sentido com trades de R válido (stop preenchido). Usar o
      // total de fechados aqui liberava o indicador com 100% falso quando
      // nenhum trade tinha stop registrado.
      return stats.planAdherence?.hasData ? (stats.planAdherence.totalWithData ?? 0) : rValid
    default:
      return closed
  }
}

function getCoverageKeyForIndicator(indicatorKey, hasPlanData) {
  switch (indicatorKey) {
    case 'expectancy':
    case 'riskOfRuin':
      return 'stop'
    case 'discipline':
      return hasPlanData ? 'plan' : 'stop'
    default:
      return null
  }
}

function sampleLockedTooltip(current, required, sampleHint) {
  const sampleLabel = sampleHint ? ` ${sampleHint}` : ''
  return `Faltam ${Math.max(0, required - current)} trade(s)${sampleLabel} para liberar (atual ${current}/${required}).`
}

function lockedTooltip({ lockReason, current, required, sampleHint, coverage, coverageKey }) {
  if (lockReason === 'coverage') {
    return coverageBlockedMessage(coverage, coverageKey, 'esta métrica')
  }
  return sampleLockedTooltip(current, required, sampleHint)
}

function IndicatorPaneCell({
  title,
  unlocked,
  value,
  suffix = '',
  tone = 'pending',
  tooltip,
  current,
  required,
  sampleHint,
  lockReason = 'sample',
  coverage = null,
  coverageKey = null,
  missing = 0
}) {
  const pendingLabel =
    !unlocked && lockReason === 'coverage'
      ? `${missing}/${MAX_MISSING_OPTIONAL_DATA}`
      : `${current}/${required}`

  return (
    <div
      className={['perf-indicators-pane__cell', unlocked ? null : 'perf-indicators-pane__cell--locked']
        .filter(Boolean)
        .join(' ')}
      data-matrix-tone={unlocked ? tone : undefined}
      title={
        unlocked
          ? tooltip
          : lockedTooltip({ lockReason, current, required, sampleHint, coverage, coverageKey })
      }
    >
      <span className="perf-indicators-pane__label">{title}</span>
      {unlocked ? (
        <span className="perf-indicators-pane__value">
          {value}
          {suffix ? <span className="perf-indicators-pane__suffix">{suffix}</span> : null}
        </span>
      ) : (
        <span className="perf-indicators-pane__pending">{pendingLabel}</span>
      )}
    </div>
  )
}

IndicatorPaneCell.propTypes = {
  title: PropTypes.string.isRequired,
  unlocked: PropTypes.bool.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  suffix: PropTypes.string,
  tone: PropTypes.string,
  tooltip: PropTypes.string,
  current: PropTypes.number,
  required: PropTypes.number,
  sampleHint: PropTypes.string,
  lockReason: PropTypes.oneOf(['sample', 'coverage']),
  coverage: PropTypes.object,
  coverageKey: PropTypes.string,
  missing: PropTypes.number
}

function StatsMatrix({ stats }) {
  if (!stats) return null

  const previewAll = PREVIEW_ALL_INDICATORS_UNLOCKED
  const coverage = stats.dataCoverage
  const sampleFor = (key) => getMatrixSampleCount(stats, key)

  const hasPlanData = previewAll
    ? PREVIEW_INDICATOR_DEMO.hasPlanData || stats.planAdherence?.hasData
    : stats.planAdherence?.hasData

  const getIndicatorLock = (key) => {
    if (previewAll) {
      return { unlocked: true, lockReason: 'sample', coverageKey: null, missing: 0 }
    }

    const sampleOk = sampleFor(key) >= MIN_TRADES_PER_INDICATOR[key]
    const coverageKey = getCoverageKeyForIndicator(key, hasPlanData)
    const coverageOk = !coverageKey || meetsCoverage(coverage, coverageKey)
    const missing = coverageKey ? missingCount(coverage, coverageKey) : 0

    if (!sampleOk) {
      return { unlocked: false, lockReason: 'sample', coverageKey, missing }
    }
    if (!coverageOk) {
      return { unlocked: false, lockReason: 'coverage', coverageKey, missing }
    }
    return { unlocked: true, lockReason: 'sample', coverageKey, missing }
  }

  const unlockedCount = previewAll
    ? Object.keys(MIN_TRADES_PER_INDICATOR).length
    : Object.keys(MIN_TRADES_PER_INDICATOR).filter((key) => getIndicatorLock(key).unlocked).length
  const totalIndicators = Object.keys(MIN_TRADES_PER_INDICATOR).length

  const rawNetExpectancy = stats.expectancyR.value - stats.breakevenR
  const netExpectancy =
    previewAll && !Number.isFinite(rawNetExpectancy)
      ? PREVIEW_INDICATOR_DEMO.netExpectancyR
      : rawNetExpectancy

  const disciplineValue = hasPlanData
    ? previewAll && stats.planAdherence?.hasData !== true
      ? PREVIEW_INDICATOR_DEMO.disciplinePct
      : stats.planAdherence.percentage
    : stats.riskIntegrity.percentage
  const riskOfRuinPct =
    previewAll && !Number.isFinite(stats.riskOfRuin?.percentage)
      ? PREVIEW_INDICATOR_DEMO.riskOfRuinPct
      : stats.riskOfRuin.percentage

  const pfValue =
    previewAll && !Number.isFinite(stats.profitFactor?.value)
      ? PREVIEW_INDICATOR_DEMO.profitFactor
      : stats.profitFactor.value

  const disciplineTitle = hasPlanData ? 'Ader. Plano' : 'Disciplina'
  const disciplineSampleHint = hasPlanData
    ? SAMPLE_HINT_BY_INDICATOR.discipline
    : SAMPLE_HINT_BY_INDICATOR.disciplineFallback

  const indicators = [
    {
      key: 'profitFactor',
      title: 'Fator Lucro',
      current: sampleFor('profitFactor'),
      required: MIN_TRADES_PER_INDICATOR.profitFactor,
      sampleHint: SAMPLE_HINT_BY_INDICATOR.profitFactor,
      tooltip: matrixTooltip(
        MATRIX_TOOLTIPS.profitFactor,
        pfValue < 1
          ? 'Ação: sistema perdedor — revise antes de aumentar volume.'
          : pfValue > 1.5
            ? 'Edge saudável — pode buscar escala com disciplina.'
            : null
      ),
      ...getIndicatorLock('profitFactor'),
      value: pfValue,
      tone: getProfitFactorTone(pfValue),
      suffix: ''
    },
    {
      key: 'discipline',
      title: disciplineTitle,
      current: sampleFor('discipline'),
      required: MIN_TRADES_PER_INDICATOR.discipline,
      sampleHint: disciplineSampleHint,
      tooltip: hasPlanData
        ? matrixTooltip(MATRIX_TOOLTIPS.planAdherence)
        : matrixTooltip(MATRIX_TOOLTIPS.stopDiscipline),
      ...getIndicatorLock('discipline'),
      value: disciplineValue,
      tone: getDisciplineTone(disciplineValue),
      suffix: '%'
    },
    {
      key: 'expectancy',
      title: 'Expect. Líq.',
      current: sampleFor('expectancy'),
      required: MIN_TRADES_PER_INDICATOR.expectancy,
      sampleHint: SAMPLE_HINT_BY_INDICATOR.expectancy,
      tooltip: matrixTooltip(MATRIX_TOOLTIPS.expectancy),
      ...getIndicatorLock('expectancy'),
      value: netExpectancy.toFixed(2),
      tone: getExpectancyTone(netExpectancy),
      suffix: 'R'
    },
    {
      key: 'riskOfRuin',
      title: 'Risco Ruína',
      current: sampleFor('riskOfRuin'),
      required: MIN_TRADES_PER_INDICATOR.riskOfRuin,
      sampleHint: SAMPLE_HINT_BY_INDICATOR.riskOfRuin,
      tooltip: matrixTooltip(MATRIX_TOOLTIPS.riskOfRuin),
      ...getIndicatorLock('riskOfRuin'),
      value: riskOfRuinPct,
      tone: getRiskOfRuinTone(riskOfRuinPct),
      suffix: '%'
    }
  ]

  return (
    <div className="bento-card perf-hero-card perf-hero-card--indicators">
      <div className="perf-hero-card__header">
        <span className="bento-card-title">Indicadores</span>
        <span className="perf-indicators-badge" aria-live="polite">
          <strong>{unlockedCount}</strong>/{totalIndicators}
          {previewAll ? (
            <span
              className="perf-indicators-badge__preview"
              title="Modo prévia no código (PREVIEW_ALL_INDICATORS_UNLOCKED)"
            >
              · prévia
            </span>
          ) : null}
        </span>
      </div>

      <div className="perf-hero-card__body perf-hero-card__body--indicators">
        <div className="perf-indicators-pane">
          {indicators.map((row) => (
            <IndicatorPaneCell
              key={row.key}
              title={row.title}
              unlocked={row.unlocked}
              value={row.value}
              suffix={row.suffix}
              tone={row.tone}
              tooltip={row.tooltip}
              current={row.current}
              required={row.required}
              sampleHint={row.sampleHint}
              lockReason={row.lockReason}
              coverage={coverage}
              coverageKey={row.coverageKey}
              missing={row.missing}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

StatsMatrix.propTypes = {
  stats: PropTypes.shape({
    totalClosedTrades: PropTypes.number,
    totalValidRTrades: PropTypes.number,
    dataCoverage: PropTypes.shape({
      closed: PropTypes.number,
      pctStop: PropTypes.number,
      pctPlan: PropTypes.number,
      minCoverage: PropTypes.number
    }),
    profitFactor: PropTypes.shape({ value: PropTypes.number }),
    expectancyR: PropTypes.shape({ value: PropTypes.number }),
    breakevenR: PropTypes.number,
    riskIntegrity: PropTypes.shape({ percentage: PropTypes.number }),
    planAdherence: PropTypes.shape({
      percentage: PropTypes.number,
      hasData: PropTypes.bool,
      totalWithData: PropTypes.number
    }),
    riskOfRuin: PropTypes.shape({ percentage: PropTypes.number })
  }).isRequired
}

export default StatsMatrix
