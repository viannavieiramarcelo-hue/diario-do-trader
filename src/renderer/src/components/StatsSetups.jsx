import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { ChevronDown, ChevronUp } from 'lucide-react'
import './StatsSetups.css'

const MIN_TRADES_REQUIRED = 15
const TOP_VISIBLE_DEFAULT = 6

const SQN_COLOR_MAP = {
  'Santo Graal': 'excellent',
  Excelente: 'excellent',
  Bom: 'good',
  Médio: 'neutral',
  Pobre: 'poor',
  'Abaixo da Média': 'poor'
}

const getSqnColorClass = (classification) => SQN_COLOR_MAP[classification] || 'neutral'

/**
 * Edge ajustado: expectativa em R penalizada pela amostra.
 * Quando trades < threshold, penaliza linearmente para evitar que setups
 * com 2 trades excelentes apareçam no topo.
 */
const adjustedEdge = (setup) => {
  const expectancy = Number.parseFloat(setup.expectancy)
  if (!Number.isFinite(expectancy)) return -Infinity
  const sampleConfidence = Math.min((setup.totalTrades || 0) / MIN_TRADES_REQUIRED, 1)
  return expectancy * sampleConfidence
}

function StatsSetups({ stats }) {
  const [expanded, setExpanded] = useState(false)

  const setups = useMemo(() => {
    if (!stats?.statsBySetup) return []
    // Ordena pelo edge ajustado (descendente)
    return [...stats.statsBySetup].sort((a, b) => adjustedEdge(b) - adjustedEdge(a))
  }, [stats?.statsBySetup])

  if (!stats) return null

  const totalSetups = setups.length
  const visibleCount = expanded ? totalSetups : Math.min(TOP_VISIBLE_DEFAULT, totalSetups)
  const visibleSetups = setups.slice(0, visibleCount)
  const remaining = totalSetups - visibleCount
  const hasMore = totalSetups > TOP_VISIBLE_DEFAULT

  return (
    <div className="bento-card area-side-10">
      <div className="bento-card-header">
        <span className="bento-card-title">Ranking de Setups</span>
        <span
          className="bento-card-sub"
          title="Setups ordenados por expectativa em R ajustada pelo tamanho da amostra. Setups com menos trades têm peso reduzido para evitar falsos positivos."
        >
          {totalSetups} setups
        </span>
      </div>

      {totalSetups > 0 ? (
        <>
          <div className="setup-stats-content setup-stats-content--grid">
            {visibleSetups.map((setup, index) => {
              const isValidated = setup.totalTrades >= MIN_TRADES_REQUIRED
              const sampleProgress = Math.min(
                100,
                Math.round((setup.totalTrades / MIN_TRADES_REQUIRED) * 100)
              )
              const wrClass = setup.winRate >= 55 ? 'high' : setup.winRate >= 45 ? 'medium' : 'low'
              const sqnClass = getSqnColorClass(setup.sqnClassification)
              const lowSampleTooltip = `Amostra baixa (${setup.totalTrades}/${MIN_TRADES_REQUIRED} trades) — números mostrados como indicação, ainda em validação.`

              return (
                <div
                  key={setup.setup}
                  className={`setup-card setup-card--rank-${index + 1} ${!isValidated ? 'low-sample' : ''}`}
                  title={!isValidated ? lowSampleTooltip : undefined}
                >
                  <div className="setup-card-header">
                    <div
                      className={`setup-rank-badge ${index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : ''}`}
                    >
                      {index + 1}
                    </div>
                    <span className="setup-name setup-name--wrap" title={setup.setup}>
                      {setup.setup}
                    </span>
                    <span className="setup-trades-count">{setup.totalTrades} trades</span>
                  </div>

                  {!isValidated && (
                    <div className="setup-sample-progress">
                      <div className="setup-sample-progress__bar">
                        <div
                          className="setup-sample-progress__fill"
                          style={{ width: `${sampleProgress}%` }}
                          aria-hidden
                        />
                      </div>
                      <span className="setup-sample-progress__label">
                        baixa confiança · N={setup.totalTrades}
                      </span>
                    </div>
                  )}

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
                      <span className="setup-stat-value">{setup.payoff || '0'}</span>
                    </div>
                    <div className="setup-stat">
                      <span className="setup-stat-label">Expectativa</span>
                      <span
                        className={`setup-stat-value ${
                          Number.parseFloat(setup.expectancy) >= 0 ? 'positive' : 'negative'
                        }`}
                      >
                        {setup.expectancy}R
                      </span>
                    </div>
                  </div>

                  {isValidated && (
                    <div className="setup-footer">
                      <span className="setup-sqn-value">SQN: {setup.sqn || '0.00'}</span>
                      <span className={`setup-sqn-badge ${sqnClass}`}>
                        {setup.sqnClassification?.toUpperCase() || 'N/A'}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {hasMore && (
            <button
              type="button"
              className="setup-toggle-btn"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
            >
              {expanded ? (
                <>
                  <ChevronUp size={14} aria-hidden />
                  Mostrar apenas top {TOP_VISIBLE_DEFAULT}
                </>
              ) : (
                <>
                  <ChevronDown size={14} aria-hidden />
                  Ver outros {remaining} setups
                </>
              )}
            </button>
          )}
        </>
      ) : (
        <div className="setup-empty-state">
          Cadastre o nome do setup nos trades para ver ranking, taxa de acerto e expectativa por
          estratégia.
        </div>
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
