import PropTypes from 'prop-types'

// Minimum trades required for accurate calculations
const MIN_TRADES_REQUIRED = 50

/**
 * Helper component for matrix card with "collecting data" state
 */
function MatrixCard({
    title,
    value,
    labelClass,
    labelText,
    gradient,
    hasEnoughData,
    currentTrades,
    suffix = '',
    tooltip = ''
}) {
    const tooltipText = !hasEnoughData
        ? `Necessário ${MIN_TRADES_REQUIRED} trades para cálculo preciso (Atual: ${currentTrades}/${MIN_TRADES_REQUIRED})`
        : tooltip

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
                        <div className="bento-card-value">{value}{suffix}</div>
                        <span className={`matrix-score-label ${labelClass}`}>
                            {labelText}
                        </span>
                    </>
                ) : (
                    <>
                        <div className="bento-card-value collecting">--</div>
                        <span className="matrix-score-label collecting">
                            Coletando Dados
                        </span>
                    </>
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
    hasEnoughData: PropTypes.bool.isRequired,
    currentTrades: PropTypes.number.isRequired,
    suffix: PropTypes.string,
    tooltip: PropTypes.string
}

function StatsMatrix({ stats }) {
    if (!stats) return null

    const currentTrades = stats.totalTrades || 0
    const hasEnoughData = currentTrades >= MIN_TRADES_REQUIRED

    // Calculate Net Expectancy variables
    const netExpectancy = stats.expectancyR.value - stats.breakevenR
    let expectancyGradient, expectancyLabelClass, expectancyLabelText

    if (netExpectancy >= 0.50) {
        expectancyGradient = 'radial-gradient(circle at top right, #a855f7, transparent)'
        expectancyLabelClass = 'exceptional'
        expectancyLabelText = 'Excepcional'
    } else if (netExpectancy >= 0.30) {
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
    } else if (netExpectancy >= 0.00) {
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
        gradient: value >= 2 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value >= 1.5 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value >= 1 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value >= 2 ? 'excellent' : value >= 1.5 ? 'good' : value >= 1 ? 'neutral' : 'poor',
        labelText: value >= 2 ? 'Excelente' : value >= 1.5 ? 'Bom' : value >= 1 ? 'Neutro' : 'Ruim'
    })

    const getBreakevenStyle = (value) => ({
        gradient: value <= 1 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value <= 2 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value <= 3 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value <= 1 ? 'excellent' : value <= 2 ? 'good' : value <= 3 ? 'neutral' : 'poor',
        labelText: value <= 1 ? 'Ótimo' : value <= 2 ? 'Bom' : value <= 3 ? 'Aceitável' : 'Alto'
    })

    const getCalmarStyle = (value) => ({
        gradient: value >= 3 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value >= 1 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value >= 0.5 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value >= 3 ? 'excellent' : value >= 1 ? 'good' : value >= 0.5 ? 'neutral' : 'poor',
        labelText: value >= 3 ? 'Excelente' : value >= 1 ? 'Bom' : value >= 0.5 ? 'Médio' : 'Fraco'
    })

    const getDisciplineStyle = (value) => ({
        gradient: value >= 90 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value >= 70 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value >= 50 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value >= 90 ? 'excellent' : value >= 70 ? 'good' : value >= 50 ? 'neutral' : 'poor',
        labelText: value >= 90 ? 'Excelente' : value >= 70 ? 'Boa' : value >= 50 ? 'Regular' : 'Baixa'
    })

    const getSqnStyle = (value, classification) => ({
        gradient: value >= 2.5 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value >= 1.7 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value >= 1 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value >= 2.5 ? 'excellent' : value >= 1.7 ? 'good' : value >= 1 ? 'neutral' : 'poor',
        labelText: classification
    })

    const getReflectionStyle = (value) => ({
        gradient: value >= 1.5 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value >= 1 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value >= 0.5 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value >= 1.5 ? 'excellent' : value >= 1 ? 'good' : value >= 0.5 ? 'neutral' : 'poor',
        labelText: value >= 1.5 ? 'Alto' : value >= 1 ? 'Bom' : value >= 0.5 ? 'Médio' : 'Baixo'
    })

    const getEfficiencyStyle = (value) => ({
        gradient: value >= 70 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value >= 50 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value >= 30 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value >= 70 ? 'excellent' : value >= 50 ? 'good' : value >= 30 ? 'neutral' : 'poor',
        labelText: value >= 70 ? 'Alta' : value >= 50 ? 'Boa' : value >= 30 ? 'Média' : 'Baixa'
    })

    const getRiskOfRuinStyle = (value) => ({
        gradient: value <= 1 ? 'radial-gradient(circle at top right, #22c55e, transparent)'
            : value <= 5 ? 'radial-gradient(circle at top right, #3b82f6, transparent)'
                : value <= 10 ? 'radial-gradient(circle at top right, #eab308, transparent)'
                    : 'radial-gradient(circle at top right, #ef4444, transparent)',
        labelClass: value <= 1 ? 'excellent' : value <= 5 ? 'good' : value <= 10 ? 'neutral' : 'poor',
        labelText: value <= 1 ? 'Mínimo' : value <= 5 ? 'Baixo' : value <= 10 ? 'Médio' : 'Alto'
    })

    const profitFactorStyle = getProfitFactorStyle(stats.profitFactor.value)
    const breakevenStyle = getBreakevenStyle(stats.breakevenR)
    const calmarValue = stats.calmarRatio?.calmarRatio || 0
    const calmarStyle = getCalmarStyle(calmarValue)
    const disciplineStyle = getDisciplineStyle(stats.riskIntegrity.percentage)
    const sqnStyle = getSqnStyle(stats.sqn.value, stats.sqn.classification)
    const reflectionStyle = getReflectionStyle(stats.reflectionIndex.ratio)
    const efficiencyStyle = getEfficiencyStyle(stats.efficiencyIndex.value)
    const riskOfRuinStyle = getRiskOfRuinStyle(stats.riskOfRuin.percentage)

    return (
        <div className="area-matrix">
            {/* Row 1 */}
            <MatrixCard
                title="Fator de Lucro"
                value={stats.profitFactor.value}
                labelClass={profitFactorStyle.labelClass}
                labelText={profitFactorStyle.labelText}
                gradient={profitFactorStyle.gradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={stats.profitFactor.value < 1
                    ? "Mede a sustentabilidade. Quantos Reais entram para cada Real que sai.\n\n💡 Dica: Sistema perdedor. Pare e revise."
                    : stats.profitFactor.value > 1.5
                        ? "Mede a sustentabilidade. Quantos Reais entram para cada Real que sai.\n\n💡 Dica: Sistema saudável. Foco em aumentar o volume."
                        : "Mede a sustentabilidade. Quantos Reais entram para cada Real que sai."
                }
            />

            <MatrixCard
                title="Expectativa"
                value={netExpectancy.toFixed(2)}
                suffix="R"
                labelClass={expectancyLabelClass}
                labelText={expectancyLabelText}
                gradient={expectancyGradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={netExpectancy < 0
                    ? "O valor médio esperado por trade em unidades de risco. A 'vantagem matemática' do seu sistema.\n\n💡 Dica: Você está pagando para operar. A casa sempre ganha neste ritmo."
                    : netExpectancy > 0.20
                        ? "O valor médio esperado por trade em unidades de risco. A 'vantagem matemática' do seu sistema.\n\n💡 Dica: Você tem uma vantagem estatística real."
                        : "O valor médio esperado por trade em unidades de risco. A 'vantagem matemática' do seu sistema."
                }
            />

            <MatrixCard
                title="Breakeven"
                value={stats.breakevenR}
                suffix="R"
                labelClass={breakevenStyle.labelClass}
                labelText={breakevenStyle.labelText}
                gradient={breakevenStyle.gradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={stats.breakevenR > 3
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
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={calmarValue < 0.5
                    ? "Retorno ajustado ao risco. Compara o quanto você ganha com o tamanho dos trancos (drawdown) que sofre.\n\n💡 Dica: O retorno não compensa o risco corrido. Estratégia muito estressante."
                    : "Retorno ajustado ao risco. Compara o quanto você ganha com o tamanho dos trancos (drawdown) que sofre."
                }
            />

            <MatrixCard
                title="Disciplina"
                value={stats.riskIntegrity.percentage}
                suffix="%"
                labelClass={disciplineStyle.labelClass}
                labelText={disciplineStyle.labelText}
                gradient={disciplineStyle.gradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={stats.riskIntegrity.percentage < 90
                    ? "Porcentagem de vezes que você respeitou o seu Stop Loss planejado.\n\n💡 Dica: Perigo. Você está movendo stops ou operando sem proteção. Corrija isso antes de qualquer outra coisa."
                    : "Porcentagem de vezes que você respeitou o seu Stop Loss planejado."
                }
            />

            <MatrixCard
                title="SQN"
                value={stats.sqn.value}
                labelClass={sqnStyle.labelClass}
                labelText={sqnStyle.labelText}
                gradient={sqnStyle.gradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={stats.sqn.value > 3.0
                    ? "Qualidade do Sistema. Mede se o resultado é fruto de habilidade consistente ou sorte aleatória.\n\n💡 Dica: Excelente. Seu sistema é robusto e escalável."
                    : stats.sqn.value < 1.6
                        ? "Qualidade do Sistema. Mede se o resultado é fruto de habilidade consistente ou sorte aleatória.\n\n💡 Dica: Difícil de operar. Resultados provavelmente aleatórios."
                        : "Qualidade do Sistema. Mede se o resultado é fruto de habilidade consistente ou sorte aleatória."
                }
            />

            {/* Row 3 */}
            <MatrixCard
                title="Reflexão"
                value={stats.reflectionIndex.ratio}
                labelClass={reflectionStyle.labelClass}
                labelText={reflectionStyle.labelText}
                gradient={reflectionStyle.gradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={stats.reflectionIndex.ratio < 0.5
                    ? "Compara se você escreve tanto sobre suas perdas quanto escreve sobre seus ganhos.\n\n💡 Dica: Você está evitando a dor da perda. Force-se a escrever mais sobre seus trades perdedores."
                    : "Compara se você escreve tanto sobre suas perdas quanto escreve sobre seus ganhos."
                }
            />

            <MatrixCard
                title="Eficiência"
                value={stats.efficiencyIndex.value}
                suffix="%"
                labelClass={efficiencyStyle.labelClass}
                labelText={efficiencyStyle.labelText}
                gradient={efficiencyStyle.gradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={stats.efficiencyIndex.value < 30
                    ? "O quanto do movimento planejado você capturou.\n\n💡 Dica: Você está saindo cedo demais (alface) ou entrando muito tarde."
                    : "O quanto do movimento planejado você capturou."
                }
            />

            <MatrixCard
                title="Risco Ruína"
                value={stats.riskOfRuin.percentage}
                suffix="%"
                labelClass={riskOfRuinStyle.labelClass}
                labelText={riskOfRuinStyle.labelText}
                gradient={riskOfRuinStyle.gradient}
                hasEnoughData={hasEnoughData}
                currentTrades={currentTrades}
                tooltip={stats.riskOfRuin.percentage >= 10
                    ? "Probabilidade estatística de perder 50% do capital.\n\n💡 Dica: ALERTA VERMELHO. Pare de operar ou reduza a mão drasticamente."
                    : stats.riskOfRuin.percentage < 1
                        ? "Probabilidade estatística de perder 50% do capital.\n\n💡 Dica: Risco de quebra desprezível."
                        : "Probabilidade estatística de perder 50% do capital."
                }
            />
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
