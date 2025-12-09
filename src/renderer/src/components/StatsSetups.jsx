import PropTypes from 'prop-types'
import './StatsSetups.css'

function StatsSetups({ stats }) {
    if (!stats) return null

    // Helper para determinar a classe de cor do SQN
    const getSqnColorClass = (classification) => {
        const classMap = {
            'Santo Graal': 'excellent',
            'Excelente': 'excellent',
            'Bom': 'good',
            'Médio': 'neutral',
            'Pobre': 'poor',
            'Abaixo da Média': 'poor'
        }
        return classMap[classification] || 'neutral'
    }

    // Constante de amostragem mínima (mesma da matriz 3x3)
    const MIN_TRADES_REQUIRED = 50

    return (
        <div className="bento-card area-side-10">
            <div className="bento-card-header">
                <span className="bento-card-title">Ranking de Setups</span>
                <span className="bento-card-sub">
                    {stats.statsBySetup?.length || 0} setups
                </span>
            </div>
            {stats.statsBySetup && stats.statsBySetup.length > 0 ? (
                <div className="setup-stats-content">
                    {stats.statsBySetup.slice(0, 8).map((setup, index) => {
                        const isIncubating = setup.totalTrades < MIN_TRADES_REQUIRED
                        const wrClass =
                            setup.winRate >= 55
                                ? 'high'
                                : setup.winRate >= 45
                                    ? 'medium'
                                    : 'low'

                        const sqnClass = getSqnColorClass(setup.sqnClassification)
                        const incubationTooltip = isIncubating
                            ? `Necessário ${MIN_TRADES_REQUIRED} trades para validação (Atual: ${setup.totalTrades}/${MIN_TRADES_REQUIRED})`
                            : ''

                        return (
                            <div
                                key={setup.setup}
                                className={`setup-card rank-${index + 1} ${isIncubating ? 'incubating' : ''}`}
                                title={incubationTooltip}
                            >
                                <div className="setup-card-header">
                                    <div className={`setup-rank-badge ${isIncubating ? 'incubating' : ''}`}>
                                        {isIncubating ? '?' : index + 1}
                                    </div>
                                    <span className="setup-name" title={setup.setup}>
                                        {setup.setup}
                                    </span>
                                    <span className="setup-trades-count">
                                        {setup.totalTrades} trades
                                    </span>
                                </div>

                                {isIncubating ? (
                                    <div className="setup-incubating-state">
                                        <span className="incubating-label">Em Validação</span>
                                        <span className="incubating-progress">
                                            {setup.totalTrades}/{MIN_TRADES_REQUIRED} trades
                                        </span>
                                    </div>
                                ) : (
                                    <>
                                        <div className="setup-stats-grid">
                                            <div className="setup-stat">
                                                <span className="setup-stat-label">Tx. Acerto</span>
                                                <span className="setup-stat-value">{setup.winRate}%</span>
                                                <div className="setup-winrate-bar">
                                                    <div
                                                        className={`setup-winrate-fill ${wrClass}`}
                                                        style={{ width: `${setup.winRate}%` }}
                                                    />
                                                </div>
                                            </div>
                                            <div className="setup-stat">
                                                <span className="setup-stat-label">Payoff</span>
                                                <span className="setup-stat-value">
                                                    {setup.payoff || '0'}
                                                </span>
                                            </div>
                                            <div className="setup-stat">
                                                <span className="setup-stat-label">Expectativa</span>
                                                <span
                                                    className={`setup-stat-value ${setup.expectancy >= 0 ? 'positive' : 'negative'
                                                        }`}
                                                >
                                                    {setup.expectancy}R
                                                </span>
                                            </div>
                                        </div>

                                        <div className="setup-footer">
                                            <span className="setup-sqn-value">
                                                SQN: {setup.sqn || '0.00'}
                                            </span>
                                            <span className={`setup-sqn-badge ${sqnClass}`}>
                                                {setup.sqnClassification?.toUpperCase() || 'N/A'}
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        )
                    })}
                </div>
            ) : (
                <div className="setup-empty-state">Nenhum setup cadastrado ainda.</div>
            )}
        </div>
    )
}

StatsSetups.propTypes = {
    stats: PropTypes.shape({
        statsBySetup: PropTypes.arrayOf(
            PropTypes.shape({
                setup: PropTypes.string.isRequired,
                winRate: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
                expectancy: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
                payoff: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
                sqn: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
                sqnClassification: PropTypes.string,
                totalTrades: PropTypes.number
            })
        )
    })
}

export default StatsSetups
