import PropTypes from 'prop-types'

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
  tooltip = ''
}) {
  const hasEnoughData = currentTrades >= requiredTrades
  const progressPct = Math.min(100, Math.round((currentTrades / requiredTrades) * 100))
  const missing = Math.max(0, requiredTrades - currentTrades)

  const tooltipText = hasEnoughData
    ? tooltip
    : `Faltam ${missing} trade(s) para liberar este indicador com confiança estatística (atual ${currentTrades}/${requiredTrades}).`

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
  tooltip: PropTypes.string
}

function StatsMatrix({ stats }) {
  if (!stats) return null

  const currentTrades = stats.totalTrades || 0
  const unlockedCount = Object.values(MIN_TRADES_PER_INDICATOR).filter(
    (req) => currentTrades >= req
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
        title="Cada indicador tem amostra mínima própria: PF/Expectativa estabilizam cedo, Risco de Ruína precisa de mais trades para confiabilidade."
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
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.profitFactor}
          tooltip={
            stats.profitFactor.value < 1
              ? 'Mede a sustentabilidade. Quantos Reais entram para cada Real que sai.\n\n💡 Dica: Sistema perdedor. Pare e revise.'
              : stats.profitFactor.value > 1.5
                ? 'Mede a sustentabilidade. Quantos Reais entram para cada Real que sai.\n\n💡 Dica: Sistema saudável. Foco em aumentar o volume.'
                : 'Mede a sustentabilidade. Quantos Reais entram para cada Real que sai.'
          }
        />

        <MatrixCard
          title="Expect. Líquida"
          value={netExpectancy.toFixed(2)}
          suffix="R"
          labelClass={expectancyLabelClass}
          labelText={expectancyLabelText}
          gradient={expectancyGradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.expectancy}
          tooltip={
            netExpectancy < 0
              ? "Quanto você espera ganhar por trade em unidades de risco (1R = seu stop). Valor líquido (bruto − custo breakeven).\n\n💡 Dica: Você está pagando para operar. A casa sempre ganha neste ritmo."
              : netExpectancy > 0.2
                ? "Quanto você espera ganhar por trade em unidades de risco (1R = seu stop). Valor líquido (bruto − custo breakeven).\n\n💡 Dica: Você tem uma vantagem estatística real."
                : "Quanto você espera ganhar por trade em unidades de risco (1R = seu stop). Valor líquido (bruto − custo breakeven)."
          }
        />

        <MatrixCard
          title="Breakeven"
          value={stats.breakevenR}
          suffix="R"
          labelClass={breakevenStyle.labelClass}
          labelText={breakevenStyle.labelText}
          gradient={breakevenStyle.gradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.breakeven}
          tooltip={
            stats.breakevenR > 3
              ? "O 'pedágio' do mercado. Quanto você começa perdendo em cada trade devido a taxas e slippage.\n\n💡 Dica: Seus custos estão comendo sua margem. Opere menos vezes ou busque movimentos maiores."
              : "O 'pedágio' do mercado. Quanto você começa perdendo em cada trade devido a taxas e slippage."
          }
        />

        {/* Row 2 */}
        <MatrixCard
          title="Calmar Ratio"
          value={calmarValue}
          labelClass={calmarStyle.labelClass}
          labelText={calmarStyle.labelText}
          gradient={calmarStyle.gradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.calmar}
          tooltip={
            calmarValue < 0.5
              ? 'Retorno anualizado ÷ maior drawdown. Mostra quanto você ganha para cada real de "tranco" sofrido. Acima de 1 é saudável; abaixo de 0.5, o drawdown consome o retorno.\n\n💡 Dica: O retorno não compensa o risco corrido. Estratégia muito estressante.'
              : 'Retorno anualizado ÷ maior drawdown. Mostra quanto você ganha para cada real de "tranco" sofrido. Acima de 1 é saudável; abaixo de 0.5, o drawdown consome o retorno.'
          }
        />

        <MatrixCard
          title={hasPlanData ? 'Ader. Plano' : 'Disciplina'}
          value={disciplineValue}
          suffix="%"
          labelClass={disciplineStyle.labelClass}
          labelText={disciplineStyle.labelText}
          gradient={disciplineStyle.gradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.discipline}
          tooltip={
            hasPlanData
              ? `Porcentagem de trades onde você seguiu seu plano de trading (${stats.planAdherence.followed}/${stats.planAdherence.totalWithData}).\n\n` +
                `📊 Seguiu o plano: WR ${stats.planAdherence.winRateFollowed}%\n` +
                `📊 Não seguiu: WR ${stats.planAdherence.winRateNotFollowed}%\n\n` +
                (stats.planAdherence.percentage < 70
                  ? '💡 Dica: Você está desviando do plano com frequência. A consistência vem da disciplina.'
                  : '💡 Dica: Boa aderência! Continue seguindo seu plano.')
              : stats.riskIntegrity.percentage < 90
                ? 'Porcentagem de vezes que você respeitou o seu Stop Loss planejado.\n\n💡 Dica: Perigo. Você está movendo stops ou operando sem proteção. Corrija isso antes de qualquer outra coisa.'
                : 'Porcentagem de vezes que você respeitou o seu Stop Loss planejado.'
          }
        />

        <MatrixCard
          title="SQN"
          value={stats.sqn.value}
          labelClass={sqnStyle.labelClass}
          labelText={sqnStyle.labelText}
          gradient={sqnStyle.gradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.sqn}
          tooltip={
            stats.sqn.value > 3.0
              ? 'Qualidade do sistema (Van Tharp): mede se seus resultados são consistentes ou aleatórios. √N × (média R ÷ desvio pop.). Acima de 2.5 é escalável; abaixo de 1.6, o edge é instável.\n\n💡 Dica: Excelente. Seu sistema é robusto e escalável.'
              : stats.sqn.value < 1.6
                ? 'Qualidade do sistema (Van Tharp): mede se seus resultados são consistentes ou aleatórios. √N × (média R ÷ desvio pop.). Acima de 2.5 é escalável; abaixo de 1.6, o edge é instável.\n\n💡 Dica: Difícil de operar. Resultados provavelmente aleatórios.'
                : 'Qualidade do sistema (Van Tharp): mede se seus resultados são consistentes ou aleatórios. √N × (média R ÷ desvio pop.). Acima de 2.5 é escalável; abaixo de 1.6, o edge é instável.'
          }
        />

        {/* Row 3 */}
        <MatrixCard
          title="Reflexão"
          value={stats.reflectionIndex.ratio}
          labelClass={reflectionStyle.labelClass}
          labelText={reflectionStyle.labelText}
          gradient={reflectionStyle.gradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.reflection}
          tooltip={
            stats.reflectionIndex.ratio < 0.5
              ? 'Compara se você escreve tanto sobre suas perdas quanto escreve sobre seus ganhos.\n\n💡 Dica: Você está evitando a dor da perda. Force-se a escrever mais sobre seus trades perdedores.'
              : 'Compara se você escreve tanto sobre suas perdas quanto escreve sobre seus ganhos.'
          }
        />

        <MatrixCard
          title="Eficiência"
          value={stats.efficiencyIndex.value}
          suffix="%"
          labelClass={efficiencyStyle.labelClass}
          labelText={efficiencyStyle.labelText}
          gradient={efficiencyStyle.gradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.efficiency}
          tooltip={
            stats.efficiencyIndex.value < 30
              ? '% do melhor cenário (MFE) que você capturou como resultado. 100% = saiu no topo; 0% = devolveu tudo. Saídas precoces e alvos curtos reduzem este índice.\n\n💡 Dica: Você está saindo cedo demais (alface) ou entrando muito tarde.'
              : '% do melhor cenário (MFE) que você capturou como resultado. 100% = saiu no topo; 0% = devolveu tudo. Saídas precoces e alvos curtos reduzem este índice.'
          }
        />

        <MatrixCard
          title="Risco Ruína"
          value={stats.riskOfRuin.percentage}
          suffix="%"
          labelClass={riskOfRuinStyle.labelClass}
          labelText={riskOfRuinStyle.labelText}
          gradient={riskOfRuinStyle.gradient}
          currentTrades={currentTrades}
          requiredTrades={MIN_TRADES_PER_INDICATOR.riskOfRuin}
          tooltip={
            stats.riskOfRuin.percentage >= 10
              ? 'Probabilidade estatística de perder 50% do capital.\n\n💡 Dica: ALERTA VERMELHO. Pare de operar ou reduza a mão drasticamente.'
              : stats.riskOfRuin.percentage < 1
                ? 'Probabilidade estatística de perder 50% do capital.\n\n💡 Dica: Risco de quebra desprezível.'
                : 'Probabilidade estatística de perder 50% do capital.'
          }
        />
      </div>
    </div>
  )
}

StatsMatrix.propTypes = {
  stats: PropTypes.shape({
    totalTrades: PropTypes.number,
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
      classification: PropTypes.string
    }),
    reflectionIndex: PropTypes.shape({ ratio: PropTypes.number }),
    efficiencyIndex: PropTypes.shape({ value: PropTypes.number }),
    riskOfRuin: PropTypes.shape({ percentage: PropTypes.number })
  }).isRequired
}

export default StatsMatrix
