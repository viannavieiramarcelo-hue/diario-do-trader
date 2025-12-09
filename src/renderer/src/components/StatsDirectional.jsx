import PropTypes from 'prop-types'
import { formatCurrency } from '../utils/math/index'
import StatsStreaks from './StatsStreaks'
import './StatsDirectional.css'

function StatsDirectional({ stats }) {
    if (!stats || !stats.directionalStats) return null

    const longStats = stats.directionalStats.long
    const shortStats = stats.directionalStats.short

    const totalDirTrades = longStats.count + shortStats.count
    const longPct =
        totalDirTrades > 0
            ? Math.round((longStats.count / totalDirTrades) * 100)
            : 0
    const shortPct =
        totalDirTrades > 0
            ? Math.round((shortStats.count / totalDirTrades) * 100)
            : 0

    const longWinRate =
        longStats.count > 0
            ? Math.round((longStats.wins / longStats.count) * 100)
            : 0
    const shortWinRate =
        shortStats.count > 0
            ? Math.round((shortStats.wins / shortStats.count) * 100)
            : 0

    // Calculate average win (from wins only, always positive)
    const longAvgWin =
        longStats.wins > 0 && longStats.totalWins
            ? Math.abs(longStats.totalWins / longStats.wins)
            : 0
    // Calculate average loss (from losses only, always positive for display)
    const longAvgLoss =
        longStats.losses > 0 && longStats.totalLosses
            ? Math.abs(longStats.totalLosses / longStats.losses)
            : 0
    // Payoff = |Avg Win| / |Avg Loss| (always positive)
    const longPayoff = longAvgLoss > 0 ? Math.abs(longAvgWin / longAvgLoss) : 0

    const shortAvgWin =
        shortStats.wins > 0 && shortStats.totalWins
            ? Math.abs(shortStats.totalWins / shortStats.wins)
            : 0
    const shortAvgLoss =
        shortStats.losses > 0 && shortStats.totalLosses
            ? Math.abs(shortStats.totalLosses / shortStats.losses)
            : 0
    const shortPayoff = shortAvgLoss > 0 ? Math.abs(shortAvgWin / shortAvgLoss) : 0

    return (
        <>
            {/* Directional Stats Grid */}
            <div className="pc3-dir-grid">
                {/* Long Block */}
                <div className="pc3-dir-block long">
                    <div className="pc3-dir-header">
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                        >
                            <polyline points="18 15 12 9 6 15"></polyline>
                        </svg>
                        <span className="pc3-dir-label">COMPRA</span>
                        <span className="pc3-dir-pct">{longPct}%</span>
                    </div>
                    <div
                        className={`pc3-dir-result ${longStats.result >= 0 ? 'positive' : 'negative'
                            }`}
                    >
                        {formatCurrency(longStats.result)}
                    </div>
                    <div className="pc3-metrics-row pc3-collapsible">
                        <div
                            className="pc3-metric"
                            title={longPayoff < 1.0
                                ? "Razão entre a Média de Ganho e a Média de Perda (em valores absolutos).\n\n💡 Dica: Ineficiente. Você perde mais quando erra do que ganha quando acerta."
                                : longPayoff >= 1.5
                                    ? "Razão entre a Média de Ganho e a Média de Perda (em valores absolutos).\n\n💡 Dica: Relação saudável. Seu ganho cobre a perda com folga."
                                    : "Razão entre a Média de Ganho e a Média de Perda (em valores absolutos)."
                            }
                        >
                            <span className="pc3-m-label">Payoff</span>
                            <span className="pc3-m-value accent">
                                {longPayoff.toFixed(2)}
                            </span>
                        </div>
                        <div className="pc3-metric">
                            <span className="pc3-m-label">Taxa</span>
                            <span className="pc3-m-value">{longWinRate}%</span>
                        </div>
                    </div>
                    <div className="pc3-metrics-row pc3-collapsible">
                        <div className="pc3-metric">
                            <span className="pc3-m-label">Média Ganho</span>
                            <span className="pc3-m-value positive">
                                {formatCurrency(longAvgWin)}
                            </span>
                        </div>
                        <div className="pc3-metric">
                            <span className="pc3-m-label">Média Perda</span>
                            <span className="pc3-m-value negative">
                                {formatCurrency(-longAvgLoss)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Short Block */}
                <div className="pc3-dir-block short">
                    <div className="pc3-dir-header">
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                        >
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                        <span className="pc3-dir-label">VENDA</span>
                        <span className="pc3-dir-pct">{shortPct}%</span>
                    </div>
                    <div
                        className={`pc3-dir-result ${shortStats.result >= 0 ? 'positive' : 'negative'
                            }`}
                    >
                        {formatCurrency(shortStats.result)}
                    </div>
                    <div className="pc3-metrics-row pc3-collapsible">
                        <div
                            className="pc3-metric"
                            title={shortPayoff < 1.0
                                ? "Razão entre a Média de Ganho e a Média de Perda (em valores absolutos).\n\n💡 Dica: Ineficiente. Você perde mais quando erra do que ganha quando acerta."
                                : shortPayoff >= 1.5
                                    ? "Razão entre a Média de Ganho e a Média de Perda (em valores absolutos).\n\n💡 Dica: Relação saudável. Seu ganho cobre a perda com folga."
                                    : "Razão entre a Média de Ganho e a Média de Perda (em valores absolutos)."
                            }
                        >
                            <span className="pc3-m-label">Payoff</span>
                            <span className="pc3-m-value accent">
                                {shortPayoff.toFixed(2)}
                            </span>
                        </div>
                        <div className="pc3-metric">
                            <span className="pc3-m-label">Taxa</span>
                            <span className="pc3-m-value">{shortWinRate}%</span>
                        </div>
                    </div>
                    <div className="pc3-metrics-row pc3-collapsible">
                        <div className="pc3-metric">
                            <span className="pc3-m-label">Média Ganho</span>
                            <span className="pc3-m-value positive">
                                {formatCurrency(shortAvgWin)}
                            </span>
                        </div>
                        <div className="pc3-metric">
                            <span className="pc3-m-label">Média Perda</span>
                            <span className="pc3-m-value negative">
                                {formatCurrency(-shortAvgLoss)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>


            {/* Streaks Section - Compact Horizontal */}
            <StatsStreaks stats={stats} />
        </>
    )
}

StatsDirectional.propTypes = {
    stats: PropTypes.shape({
        directionalStats: PropTypes.shape({
            long: PropTypes.shape({
                count: PropTypes.number,
                wins: PropTypes.number,
                losses: PropTypes.number,
                result: PropTypes.number,
                totalWins: PropTypes.number,
                totalLosses: PropTypes.number
            }),
            short: PropTypes.shape({
                count: PropTypes.number,
                wins: PropTypes.number,
                losses: PropTypes.number,
                result: PropTypes.number,
                totalWins: PropTypes.number,
                totalLosses: PropTypes.number
            })
        }),
        streaks: PropTypes.shape({
            currentStreak: PropTypes.shape({
                type: PropTypes.string,
                length: PropTypes.number
            }),
            maxWinStreak: PropTypes.number,
            avgWinStreak: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
            maxLossStreak: PropTypes.number,
            avgLossStreak: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
            expectedMaxLossStreak: PropTypes.number
        })
    }).isRequired
}

export default StatsDirectional
