import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { calculateStatsBySetup } from '../utils/math/advanced'
import { meetsCoverage, coverageBlockedMessage } from '../utils/stats/dataCoverage'
import './StatsSetups.css'

const MIN_TRADES_REQUIRED = 15
const TOP_VISIBLE_DEFAULT = 6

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

function StatsSetups({ stats, trades }) {
  const [expanded, setExpanded] = useState(false)
  const [directionFilter, setDirectionFilter] = useState('all')

  const setups = useMemo(() => {
    // Se directionFilter for 'all', usamos os dados já calculados no stats (otimização)
    if (directionFilter === 'all' && stats?.statsBySetup) {
      return [...stats.statsBySetup].sort((a, b) => adjustedEdge(b) - adjustedEdge(a))
    }

    if (!trades || trades.length === 0) return []

    // Filtra os trades pela direção
    const filteredTrades = trades.filter((t) => {
      if (directionFilter === 'long') return t.tipo_operacao === 'Compra'
      if (directionFilter === 'short') return t.tipo_operacao === 'Venda'
      return true
    })

    // Recalcula statsBySetup on the fly
    const rawSetups = calculateStatsBySetup(filteredTrades)
    return rawSetups.sort((a, b) => adjustedEdge(b) - adjustedEdge(a))
  }, [stats?.statsBySetup, trades, directionFilter])

  if (!stats) return null

  const setupCoverageOk = meetsCoverage(stats.dataCoverage, 'setup')
  const totalSetups = setups.length
  const visibleCount = expanded ? totalSetups : Math.min(TOP_VISIBLE_DEFAULT, totalSetups)
  const visibleSetups = setups.slice(0, visibleCount)
  const remaining = totalSetups - visibleCount
  const hasMore = totalSetups > TOP_VISIBLE_DEFAULT

  return (
    <div className="bento-card area-side-10">
      <div className="bento-card-header">
        <span className="bento-card-title">Ranking de Setups</span>

        {setupCoverageOk ? (
          <div className="setup-direction-filter">
            <button
              className={directionFilter === 'all' ? 'active' : ''}
              onClick={() => setDirectionFilter('all')}
            >
              Todos
            </button>
            <button
              className={directionFilter === 'long' ? 'active' : ''}
              onClick={() => setDirectionFilter('long')}
            >
              Compra
            </button>
            <button
              className={directionFilter === 'short' ? 'active' : ''}
              onClick={() => setDirectionFilter('short')}
            >
              Venda
            </button>
          </div>
        ) : null}
      </div>

      {!setupCoverageOk ? (
        <div className="setup-empty-state" role="status">
          <p className="setup-empty-state__title">Coletando ranking de setups</p>
          <p className="setup-empty-state__body">
            {coverageBlockedMessage(stats.dataCoverage, 'setup', 'o ranking por estratégia')}
          </p>
        </div>
      ) : totalSetups > 0 ? (
        <>
          <div className="setup-stats-content setup-stats-content--grid">
            {visibleSetups.map((setup, index) => {
              const isValidated = setup.totalTrades >= MIN_TRADES_REQUIRED
              const sampleProgress = Math.min(
                100,
                Math.round((setup.totalTrades / MIN_TRADES_REQUIRED) * 100)
              )
              const lowSampleTooltip = `Amostra baixa (${setup.totalTrades}/${MIN_TRADES_REQUIRED} trades) — números mostrados como indicação, ainda em validação.`

              return (
                <div
                  key={setup.setup}
                  className={`setup-card setup-card--rank-${index + 1} ${!isValidated ? 'low-sample' : ''}`}
                  title={!isValidated ? lowSampleTooltip : undefined}
                >
                  <div className="setup-card-header">
                    <div
                      className={`setup-rank-badge ${index < 3 ? 'setup-rank-badge--top' : ''}`}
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

                  <div className="setup-stats-list">
                    <div className="setup-stat-row">
                      <span className="setup-stat-row-label">Tx. Acerto</span>
                      <span className="setup-stat-row-dots" />
                      <span className="setup-stat-row-value">{setup.winRate}%</span>
                    </div>
                    <div className="setup-stat-row">
                      <span className="setup-stat-row-label">Payoff</span>
                      <span className="setup-stat-row-dots" />
                      <span className="setup-stat-row-value">{setup.payoff || '0'}</span>
                    </div>
                    <div className="setup-stat-row">
                      <span className="setup-stat-row-label">Expectativa</span>
                      <span className="setup-stat-row-dots" />
                      <span
                        className={`setup-stat-row-value ${
                          Number.parseFloat(setup.expectancy) > 0 ? 'positive' : Number.parseFloat(setup.expectancy) < 0 ? 'negative' : 'neutral'
                        }`}
                      >
                        {setup.expectancy}R
                      </span>
                    </div>
                  </div>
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
    dataCoverage: PropTypes.shape({
      closed: PropTypes.number,
      pctSetup: PropTypes.number,
      minCoverage: PropTypes.number
    }),
    statsBySetup: PropTypes.arrayOf(
      PropTypes.shape({
        setup: PropTypes.string.isRequired,
        winRate: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
        expectancy: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
        payoff: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
        totalTrades: PropTypes.number
      })
    )
  })
}

export default StatsSetups
