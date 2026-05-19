import PropTypes from 'prop-types'
import { matrixTooltip, MATRIX_TOOLTIPS } from '../utils/performanceTooltips'

/**
 * Threshold mínimo de amostra por indicador.
 * Cada métrica tem complexidade estatística diferente: PF/Expectativa estabilizam cedo,
 * Risco de Ruína precisa de mais trades para confiabilidade real.
 */
const MIN_TRADES_PER_INDICATOR = {
  profitFactor: 20,
  expectancy: 20,
  breakeven: 10,
  calmar: 30,
  discipline: 15,
  sqn: 30,
  reflection: 15,
  efficiency: 25,
  riskOfRuin: 50
}

/** Rótulo da amostra exibido na barra de progresso de cada card. */
const SAMPLE_HINT_BY_INDICATOR = {
  profitFactor: 'fechados',
  expectancy: 'com R válido',
  breakeven: 'com R válido',
  calmar: 'fechados',
  discipline: 'com dado de plano',
  sqn: 'com R válido',
  reflection: 'fechados',
  efficiency: 'com MFE/alvo',
  riskOfRuin: 'com R válido'
}

function getMatrixSampleCount(stats, indicatorKey) {
  const closed = stats.totalClosedTrades ?? 0
  const rValid = stats.totalValidRTrades ?? stats.expectancyR?.tradesAnalisados ?? 0
  const efficiencyN = stats.efficiencyIndex?.tradesAnalisados ?? 0

  switch (indicatorKey) {
    case 'profitFactor':
    case 'calmar':
    case 'reflection':
      return closed
    case 'expectancy':
    case 'breakeven':
    case 'sqn':
    case 'riskOfRuin':
      return rValid
    case 'efficiency':
      return efficiencyN
    case 'discipline':
      return stats.planAdherence?.hasData ? stats.planAdherence.totalWithData ?? 0 : closed
    default:
      return closed
  }
}

/**
 * Card da matriz com estado "coletando dados" gradual.
 * Mostra barra de progresso quando ainda não atingiu o sample mínimo do indicador.
 */
function MatrixCard({
  title,
  value,
  labelClass,
  labelText,
  gradient,
  currentTrades,
  requiredTrades,
  suffix = '',
  tooltip = '',
  sampleHint = ''
}) {
  const hasEnoughData = currentTrades >= requiredTrades
  const progressPct = Math.min(100, Math.round((currentTrades / requiredTrades) * 100))
  const missing = Math.max(0, requiredTrades - currentTrades)
  const sampleLabel = sampleHint ? ` ${sampleHint}` : ''

  const tooltipText = hasEnoughData
    ? tooltip
    : `Faltam ${missing} trade(s)${sampleLabel} para liberar este indicador (atual ${currentTrades}/${requiredTrades}).`

  return (
    <div
      className={`matrix-card ${!hasEnoughData ? 'collecting' : ''}`}
      style={{
        '--matrix-gradient': hasEnoughData ? gradient : 'none'
      }}
      title={tooltipText}
    >
      <span className="bento-card-title">{title}</span>
      <div className="matrix-card-content">
        {hasEnoughData ? (
          <>
            <div className="bento-card-value">
              {value}
              {suffix}
            </div>
            <span className={`matrix-score-label ${labelClass}`}>{labelText}</span>
          </>
        ) : (
          <div className="matrix-card-pending">
            <div className="matrix-card-pending__progress">
              <div
                className="matrix-card-pending__bar"
                style={{ width: `${progressPct}%` }}
                aria-hidden
              />
            </div>
            <span className="matrix-card-pending__hint">
              +{missing} trades
              <span className="matrix-card-pending__hint-sub">
                {currentTrades}/{requiredTrades}
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

MatrixCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  labelClass: PropTypes.string,
  labelText: PropTypes.string,
  gradient: PropTypes.string,
  currentTrades: PropTypes.number.isRequired,
  requiredTrades: PropTypes.number.isRequired,
  suffix: PropTypes.string,
  tooltip: PropTypes.string,
  sampleHint: PropTypes.string
}

function StatsMatrix({ stats }) {
  if (!stats) return null

  const sampleFor = (key) => getMatrixSampleCount(stats, key)
  const unlockedCount = Object.keys(MIN_TRADES_PER_INDICATOR).filter(
    (key) => sampleFor(key) >= MIN_TRADES_PER_INDICATOR[key]
  ).length
  const totalIndicators = Object.keys(MIN_TRADES_PER_INDICATOR).length

  // Calculate Net Expectancy variables
  const netExpectancy = stats.expectancyR.value - stats.breakevenR
  let expectancyGradient, expectancyLabelClass, expectancyLabelText

  if (netExpectancy >= 0.5) {
    expectancyGradient = 'radial-gradient(circle at top right, #4338ca, transparent)'
    expectancyLabelClass = 'exceptional'
    expectancyLabelText = 'Excepcional'
  } else if (netExpectancy >= 0.3) {
    expectancyGradient = 'radial-gradient(circle at top right, #84cc16, transparent)'
    expectancyLabelClass = 'neon-green'
    expectancyLabelText = 'Excelente'
  } else if (netExpectancy >= 0.15) {
    expectancyGradient = 'radial-gradient(circle at top right, #22c55e, transparent)'
    expectancyLabelClass = 'excellent'
    expectancyLabelText = 'Bom'
  } else if (netExpectancy >= 0.05) {
    expectancyGradient = 'radial-gradient(circle at top right, #eab308, transparent)'
    expectancyLabelClass = 'neutral'
    expectancyLabelText = 'Marginal'
  } else if (netExpectancy >= 0.0) {
    expectancyGradient = 'radial-gradient(circle at top right, #f97316, transparent)'
    expectancyLabelClass = 'orange'
    expectancyLabelText = 'Breakeven'
  } else {
    expectancyGradient = 'radial-gradient(circle at top right, #ef4444, transparent)'
    expectancyLabelClass = 'poor'
    expectancyLabelText = 'Sistema Perdedor'
  }

  // Helper functions for determining gradient and label
  const getProfitFactorStyle = (value) => ({
    gradient:
      value >= 2
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value >= 1.5
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value >= 1
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass: value >= 2 ? 'excellent' : value >= 1.5 ? 'good' : value >= 1 ? 'neutral' : 'poor',
    labelText: value >= 2 ? 'Excelente' : value >= 1.5 ? 'Bom' : value >= 1 ? 'Neutro' : 'Ruim'
  })

  const getBreakevenStyle = (value) => ({
    gradient:
      value <= 1
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value <= 2
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value <= 3
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass: value <= 1 ? 'excellent' : value <= 2 ? 'good' : value <= 3 ? 'neutral' : 'poor',
    labelText: value <= 1 ? 'Ótimo' : value <= 2 ? 'Bom' : value <= 3 ? 'Aceitável' : 'Alto'
  })

  const getCalmarStyle = (value) => ({
    gradient:
      value >= 3
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value >= 1
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value >= 0.5
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass: value >= 3 ? 'excellent' : value >= 1 ? 'good' : value >= 0.5 ? 'neutral' : 'poor',
    labelText: value >= 3 ? 'Excelente' : value >= 1 ? 'Bom' : value >= 0.5 ? 'Médio' : 'Fraco'
  })

  const getDisciplineStyle = (value) => ({
    gradient:
      value >= 90
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value >= 70
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value >= 50
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass: value >= 90 ? 'excellent' : value >= 70 ? 'good' : value >= 50 ? 'neutral' : 'poor',
    labelText: value >= 90 ? 'Excelente' : value >= 70 ? 'Boa' : value >= 50 ? 'Regular' : 'Baixa'
  })

  const getSqnStyle = (value, classification) => ({
    gradient:
      value >= 2.5
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value >= 1.7
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value >= 1
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass:
      value >= 2.5 ? 'excellent' : value >= 1.7 ? 'good' : value >= 1 ? 'neutral' : 'poor',
    labelText: classification
  })

  const getReflectionStyle = (value) => ({
    gradient:
      value >= 1.5
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value >= 1
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value >= 0.5
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass:
      value >= 1.5 ? 'excellent' : value >= 1 ? 'good' : value >= 0.5 ? 'neutral' : 'poor',
    labelText: value >= 1.5 ? 'Alto' : value >= 1 ? 'Bom' : value >= 0.5 ? 'Médio' : 'Baixo'
  })

  const getEfficiencyStyle = (value) => ({
    gradient:
      value >= 70
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value >= 50
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value >= 30
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass: value >= 70 ? 'excellent' : value >= 50 ? 'good' : value >= 30 ? 'neutral' : 'poor',
    labelText: value >= 70 ? 'Alta' : value >= 50 ? 'Boa' : value >= 30 ? 'Média' : 'Baixa'
  })

  const getRiskOfRuinStyle = (value) => ({
    gradient:
      value <= 1
        ? 'radial-gradient(circle at top right, #22c55e, transparent)'
        : value <= 5
          ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
          : value <= 10
            ? 'radial-gradient(circle at top right, #eab308, transparent)'
            : 'radial-gradient(circle at top right, #ef4444, transparent)',
    labelClass: value <= 1 ? 'excellent' : value <= 5 ? 'good' : value <= 10 ? 'neutral' : 'poor',
    labelText: value <= 1 ? 'Mínimo' : value <= 5 ? 'Baixo' : value <= 10 ? 'Médio' : 'Alto'
  })

  const profitFactorStyle = getProfitFactorStyle(stats.profitFactor.value)
  const breakevenStyle = getBreakevenStyle(stats.breakevenR)
  const calmarValue = stats.calmarRatio?.calmarRatio || 0
  const calmarStyle = getCalmarStyle(calmarValue)
  // Usa planAdherence quando há dados, senão fallback para riskIntegrity
  const hasPlanData = stats.planAdherence?.hasData
  const disciplineValue = hasPlanData
    ? stats.planAdherence.percentage
    : stats.riskIntegrity.percentage
  const disciplineStyle = getDisciplineStyle(disciplineValue)
  const sqnStyle = getSqnStyle(stats.sqn.value, stats.sqn.classification)
  const reflectionStyle = getReflectionStyle(stats.reflectionIndex.ratio)
  const efficiencyStyle = getEfficiencyStyle(stats.efficiencyIndex.value)
  const riskOfRuinStyle = getRiskOfRuinStyle(stats.riskOfRuin.percentage)

  return (
    <div className="area-matrix-wrapper">
      <div
        className="area-matrix-header"
        title="Cada card exige amostra mínima (fechados, com R válido ou com MFE). Trades abertos não contam."
      >
        <span className="area-matrix-header__title">Matriz de Indicadores</span>
        <span className="area-matrix-header__progress" aria-live="polite">
          <strong>{unlockedCount}</strong>/{totalIndicators} disponíveis
        </span>
      </div>

      <div className="area-matrix">
        {/* Row 1 */}
        <MatrixCard
          title="Fator de Lucro"
          value={stats.profitFactor.value}
          labelClass={profitFactorStyle.labelClass}
          labelText={profitFactorStyle.labelText}
          gradient={profitFactorStyle.gradient}
          currentTrades={sampleFor('profitFactor')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.profitFactor}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.profitFactor}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.profitFactor,
            stats.profitFactor.value < 1
              ? 'Ação: sistema perdedor — revise antes de aumentar volume.'
              : stats.profitFactor.value > 1.5
                ? 'Edge saudável — pode buscar escala com disciplina.'
                : null
          )}
        />

        <MatrixCard
          title="Expect. Líquida"
          value={netExpectancy.toFixed(2)}
          suffix="R"
          labelClass={expectancyLabelClass}
          labelText={expectancyLabelText}
          gradient={expectancyGradient}
          currentTrades={sampleFor('expectancy')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.expectancy}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.expectancy}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.expectancy,
            netExpectancy < 0
              ? 'Ação: expectativa líquida negativa — custos comem o edge.'
              : netExpectancy > 0.2
                ? 'Expectativa líquida sólida neste recorte.'
                : null
          )}
        />

        <MatrixCard
          title="Breakeven"
          value={stats.breakevenR}
          suffix="R"
          labelClass={breakevenStyle.labelClass}
          labelText={breakevenStyle.labelText}
          gradient={breakevenStyle.gradient}
          currentTrades={sampleFor('breakeven')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.breakeven}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.breakeven}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.breakeven,
            stats.breakevenR > 3
              ? 'Ação: custos altos — reduza frequência ou busque alvos maiores.'
              : null
          )}
        />

        {/* Row 2 */}
        <MatrixCard
          title="Calmar Ratio"
          value={calmarValue}
          labelClass={calmarStyle.labelClass}
          labelText={calmarStyle.labelText}
          gradient={calmarStyle.gradient}
          currentTrades={sampleFor('calmar')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.calmar}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.calmar}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.calmar,
            calmarValue < 0.5 ? 'Ação: retorno não compensa o estresse do drawdown.' : null
          )}
        />

        <MatrixCard
          title={hasPlanData ? 'Ader. Plano' : 'Disciplina'}
          value={disciplineValue}
          suffix="%"
          labelClass={disciplineStyle.labelClass}
          labelText={disciplineStyle.labelText}
          gradient={disciplineStyle.gradient}
          currentTrades={sampleFor('discipline')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.discipline}
          sampleHint={
            hasPlanData
              ? SAMPLE_HINT_BY_INDICATOR.discipline
              : SAMPLE_HINT_BY_INDICATOR.profitFactor
          }
          tooltip={
            hasPlanData
              ? matrixTooltip(
                  MATRIX_TOOLTIPS.planAdherence,
                  `Seguiu: WR ${stats.planAdherence.winRateFollowed}% · Não seguiu: ${stats.planAdherence.winRateNotFollowed}%` +
                    (stats.planAdherence.percentage < 70
                      ? '\nAção: aderência baixa — volte ao plano antes de escalar.'
                      : null)
                )
              : matrixTooltip(
                  MATRIX_TOOLTIPS.stopDiscipline,
                  stats.riskIntegrity.percentage < 90
                    ? 'Ação: stops violados com frequência — priorize proteção.'
                    : null
                )
          }
        />

        <MatrixCard
          title="SQN"
          value={stats.sqn.value}
          labelClass={sqnStyle.labelClass}
          labelText={sqnStyle.labelText}
          gradient={sqnStyle.gradient}
          currentTrades={sampleFor('sqn')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.sqn}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.sqn}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.sqn,
            stats.sqn.value > 3.0
              ? 'SQN excelente — sistema robusto neste recorte.'
              : stats.sqn.value < 1.6
                ? 'SQN baixo — resultados podem ser aleatórios; aumente N.'
                : null
          )}
        />

        {/* Row 3 */}
        <MatrixCard
          title="Reflexão"
          value={stats.reflectionIndex.ratio}
          labelClass={reflectionStyle.labelClass}
          labelText={reflectionStyle.labelText}
          gradient={reflectionStyle.gradient}
          currentTrades={sampleFor('reflection')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.reflection}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.reflection}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.reflection,
            stats.reflectionIndex.ratio < 0.5
              ? 'Ação: escreva mais sobre perdas no diário.'
              : null
          )}
        />

        <MatrixCard
          title="Eficiência"
          value={stats.efficiencyIndex.value}
          suffix="%"
          labelClass={efficiencyStyle.labelClass}
          labelText={efficiencyStyle.labelText}
          gradient={efficiencyStyle.gradient}
          currentTrades={sampleFor('efficiency')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.efficiency}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.efficiency}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.efficiency,
            stats.efficiencyIndex.value < 30
              ? 'Ação: saídas precoces — teste parciais ou trail mais largo.'
              : null
          )}
        />

        <MatrixCard
          title="Risco Ruína"
          value={stats.riskOfRuin.percentage}
          suffix="%"
          labelClass={riskOfRuinStyle.labelClass}
          labelText={riskOfRuinStyle.labelText}
          gradient={riskOfRuinStyle.gradient}
          currentTrades={sampleFor('riskOfRuin')}
          requiredTrades={MIN_TRADES_PER_INDICATOR.riskOfRuin}
          sampleHint={SAMPLE_HINT_BY_INDICATOR.riskOfRuin}
          tooltip={matrixTooltip(
            MATRIX_TOOLTIPS.riskOfRuin,
            stats.riskOfRuin.percentage >= 10
              ? 'Ação: risco crítico — reduza mão ou pause.'
              : stats.riskOfRuin.percentage < 1
                ? 'Risco de ruína baixo neste modelo.'
                : null
          )}
        />
      </div>
    </div>
  )
}

StatsMatrix.propTypes = {
  stats: PropTypes.shape({
    totalTrades: PropTypes.number,
    totalClosedTrades: PropTypes.number,
    totalValidRTrades: PropTypes.number,
    profitFactor: PropTypes.shape({ value: PropTypes.number }),
    expectancyR: PropTypes.shape({ value: PropTypes.number }),
    breakevenR: PropTypes.number,
    calmarRatio: PropTypes.shape({ calmarRatio: PropTypes.number }),
    riskIntegrity: PropTypes.shape({ percentage: PropTypes.number }),
    planAdherence: PropTypes.shape({
      percentage: PropTypes.number,
      hasData: PropTypes.bool,
      followed: PropTypes.number,
      totalWithData: PropTypes.number,
      winRateFollowed: PropTypes.number,
      winRateNotFollowed: PropTypes.number
    }),
    sqn: PropTypes.shape({
      value: PropTypes.number,
      classification: PropTypes.string,
      tradesAnalisados: PropTypes.number
    }),
    reflectionIndex: PropTypes.shape({ ratio: PropTypes.number }),
    efficiencyIndex: PropTypes.shape({
      value: PropTypes.number,
      tradesAnalisados: PropTypes.number
    }),
    riskOfRuin: PropTypes.shape({ percentage: PropTypes.number })
  }).isRequired
}

export default StatsMatrix
