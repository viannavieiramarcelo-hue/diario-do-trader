import PropTypes from 'prop-types'
import { formatCurrency } from '../utils/math/index'

function StatsKPICards({ stats }) {
    if (!stats) return null

    return (
        <div className="stats-kpi-row">
            {/* 1. Resultado Líquido */}
            <div
                className="bento-card area-kpi-1"
                style={{
                    background:
                        stats.netResult > 0
                            ? 'radial-gradient(circle at top right, rgba(34, 197, 94, 0.15), transparent 70%), var(--cor-fundo-claro)'
                            : stats.netResult < 0
                                ? 'radial-gradient(circle at top right, rgba(239, 68, 68, 0.15), transparent 70%), var(--cor-fundo-claro)'
                                : 'var(--cor-fundo-claro)'
                }}
                title="Soma de todos os resultados líquidos (Bruto - Custos Operacionais - IRRF)."
            >
                <div className="bento-card-header">
                    <span className="bento-card-title">Resultado Líquido</span>
                </div>
                <div
                    className="bento-card-value"
                    style={{
                        color:
                            stats.netResult >= 0 ? 'var(--cor-success)' : 'var(--cor-danger)'
                    }}
                >
                    {formatCurrency(stats.netResult)}
                </div>
                <div
                    className="bento-card-sub"
                    style={{
                        display: 'flex',
                        gap: '12px',
                        marginTop: '8px'
                    }}
                >
                    <span
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            color: 'var(--cor-success)',
                            fontSize: '0.8rem',
                            fontWeight: '600'
                        }}
                    >
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="18 15 12 9 6 15" />
                        </svg>
                        {formatCurrency(stats.totalGains)}
                    </span>
                    <span
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            color: 'var(--cor-danger)',
                            fontSize: '0.8rem',
                            fontWeight: '600'
                        }}
                    >
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                        {formatCurrency(Math.abs(stats.totalLosses))}
                    </span>
                </div>
            </div>


            {/* 2. Taxa de Acerto */}
            <div
                className="bento-card area-kpi-2"
                title={stats.winRate.percentage < 40
                    ? "Porcentagem de trades onde o resultado líquido foi maior que zero.\n\n💡 Dica: Sua taxa exige um Payoff altíssimo (> 2.0) para compensar."
                    : stats.winRate.percentage > 60
                        ? "Porcentagem de trades onde o resultado líquido foi maior que zero.\n\n💡 Dica: Alta precisão. Você pode se dar ao luxo de um Payoff menor."
                        : "Porcentagem de trades onde o resultado líquido foi maior que zero."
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

            {/* 3. Drawdown Máximo */}
            <div
                className="bento-card area-kpi-3"
                title={stats.maxDrawdown.percentage > 30
                    ? "A maior queda percentual registrada entre um topo de saldo (pico) e um fundo subsequente.\n\n💡 Dica: Crítico. Sua estratégia é muito volátil para o tamanho da conta."
                    : stats.maxDrawdown.percentage <= 10
                        ? "A maior queda percentual registrada entre um topo de saldo (pico) e um fundo subsequente.\n\n💡 Dica: Gestão de risco conservadora e segura."
                        : "A maior queda percentual registrada entre um topo de saldo (pico) e um fundo subsequente."
                }
            >
                <div className="bento-card-header">
                    <span className="bento-card-title">Drawdown Máximo</span>
                </div>
                <div
                    className="bento-card-value"
                    style={{ color: 'var(--cor-danger)' }}
                >
                    {formatCurrency(-stats.maxDrawdown.value)}
                </div>
                <div className="bento-card-sub">do pico</div>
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
            percentage: PropTypes.string,
            wins: PropTypes.number,
            losses: PropTypes.number
        }),
        maxDrawdown: PropTypes.shape({
            value: PropTypes.number,
            percentage: PropTypes.number
        }),
        riskReturnRatio: PropTypes.number
    }).isRequired
}

export default StatsKPICards
