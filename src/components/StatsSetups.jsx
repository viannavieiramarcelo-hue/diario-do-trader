import { useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react'
import { meetsCoverage, coverageBlockedMessage, missingCount } from '../utils/stats/dataCoverage'
import './StatsSetups.css'

const MIN_TRADES_REQUIRED = 15
const TOP_VISIBLE_DEFAULT = 8
const NO_SETUP_LABEL = 'Sem Setup'

/**
 * Edge ajustado: expectativa em R penalizada pela amostra.
 */
const adjustedEdge = (setup) => {
  const expectancy = Number.parseFloat(setup.expectancy)
  if (!Number.isFinite(expectancy)) return -Infinity
  const sampleConfidence = Math.min((setup.totalTrades || 0) / MIN_TRADES_REQUIRED, 1)
  return expectancy * sampleConfidence
}

function isNoSetupRow(setup) {
  const name = String(setup?.setup || '').trim()
  return name === '' || name.toLowerCase() === NO_SETUP_LABEL.toLowerCase()
}

function formatWinRate(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  const rounded = Math.round(n * 10) / 10
  return `${Number.isInteger(rounded) ? Math.trunc(rounded) : rounded.toFixed(1)}%`
}

function formatPayoff(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return '—'
  return n.toFixed(2)
}

function formatExpectancy(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  const sign = n > 0 ? '+' : ''
  return `${sign}${n.toFixed(2)}R`
}

function toneClass(value, { invert = false } = {}) {
  const n = Number(value)
  if (!Number.isFinite(n) || n === 0) return 'is-neutral'
  const positive = invert ? n < 0 : n > 0
  return positive ? 'is-positive' : 'is-negative'
}

function StatsSetups({ stats }) {
  const [expanded, setExpanded] = useState(false)

  const { namedSetups, noSetupRow } = useMemo(() => {
    const raw = Array.isArray(stats?.statsBySetup) ? [...stats.statsBySetup] : []
    const named = []
    let orphan = null

    for (const row of raw) {
      if (isNoSetupRow(row)) orphan = row
      else named.push(row)
    }

    named.sort((a, b) => adjustedEdge(b) - adjustedEdge(a))
    return { namedSetups: named, noSetupRow: orphan }
  }, [stats?.statsBySetup])

  if (!stats) return null

  const setupCoverageOk = meetsCoverage(stats.dataCoverage, 'setup')
  const visibleNamed = expanded
    ? namedSetups
    : namedSetups.slice(0, TOP_VISIBLE_DEFAULT)
  const remaining = namedSetups.length - visibleNamed.length
  const hasMore = namedSetups.length > TOP_VISIBLE_DEFAULT
  const hasAnyRow = namedSetups.length > 0 || Boolean(noSetupRow)

  return (
    <div className="bento-card stats-raiox">
      <div className="bento-card-header">
        <span className="bento-card-title">Raio-X de Setups</span>
        {!setupCoverageOk && hasAnyRow ? (
          <span
            className="stats-raiox__coverage-chip"
            title={coverageBlockedMessage(stats.dataCoverage, 'setup', 'o ranking por estratégia')}
          >
            {missingCount(stats.dataCoverage, 'setup')} sem setup
          </span>
        ) : null}
      </div>

      {!hasAnyRow ? (
        <div className="setup-empty-state" role="status">
          <p className="setup-empty-state__title">Sem setups neste recorte</p>
          <p className="setup-empty-state__body">
            Cadastre o nome do setup nos trades para ver taxa de acerto, payoff e expectativa por
            estratégia.
          </p>
        </div>
      ) : !setupCoverageOk && namedSetups.length === 0 ? (
        <div className="setup-empty-state" role="status">
          <p className="setup-empty-state__title">Coletando raio-X de setups</p>
          <p className="setup-empty-state__body">
            {coverageBlockedMessage(stats.dataCoverage, 'setup', 'o ranking por estratégia')}
          </p>
          {noSetupRow ? (
            <p className="stats-raiox__orphan-note">
              <AlertTriangle size={14} aria-hidden />
              {noSetupRow.totalTrades} trades em «Sem Setup (Indisciplina)» — preencha o Diário para
              destravar o raio-X.
            </p>
          ) : null}
        </div>
      ) : (
        <>
          {!setupCoverageOk ? (
            <p className="stats-raiox__coverage-banner" role="status">
              {coverageBlockedMessage(stats.dataCoverage, 'setup', 'o ranking por estratégia')}
            </p>
          ) : null}

          <div className="stats-raiox__table-wrap">
            <table className="stats-raiox__table">
              <thead>
                <tr>
                  <th scope="col">Setup</th>
                  <th scope="col" className="is-num">
                    Trades
                  </th>
                  <th scope="col" className="is-num">
                    Tx. Acerto
                  </th>
                  <th scope="col" className="is-num">
                    Payoff
                  </th>
                  <th scope="col" className="is-num">
                    Expect.
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleNamed.map((setup, index) => {
                  const lowSample = setup.totalTrades < MIN_TRADES_REQUIRED
                  return (
                    <tr
                      key={setup.setup}
                      className={lowSample ? 'is-low-sample' : undefined}
                      title={
                        lowSample
                          ? `Amostra baixa (${setup.totalTrades}/${MIN_TRADES_REQUIRED}) — indicação.`
                          : undefined
                      }
                    >
                      <td className="stats-raiox__setup-cell">
                        <span className="stats-raiox__index" aria-hidden>
                          {index + 1}
                        </span>
                        <span className="stats-raiox__setup-name" title={setup.setup}>
                          {setup.setup}
                        </span>
                      </td>
                      <td className="is-num">{setup.totalTrades}</td>
                      <td className={`is-num ${toneClass(setup.winRate - 50)}`}>
                        {formatWinRate(setup.winRate)}
                      </td>
                      <td className="is-num">{formatPayoff(setup.payoff)}</td>
                      <td className={`is-num ${toneClass(setup.expectancy)}`}>
                        {formatExpectancy(setup.expectancy)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              {noSetupRow ? (
                <tfoot>
                  <tr className="stats-raiox__orphan-row">
                    <td className="stats-raiox__setup-cell">
                      <AlertTriangle size={14} className="stats-raiox__orphan-icon" aria-hidden />
                      <span className="stats-raiox__setup-name">Sem Setup (Indisciplina)</span>
                    </td>
                    <td className="is-num">{noSetupRow.totalTrades}</td>
                    <td className={`is-num ${toneClass(noSetupRow.winRate - 50)}`}>
                      {formatWinRate(noSetupRow.winRate)}
                    </td>
                    <td className="is-num">{formatPayoff(noSetupRow.payoff)}</td>
                    <td className={`is-num ${toneClass(noSetupRow.expectancy)}`}>
                      {formatExpectancy(noSetupRow.expectancy)}
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>

          {hasMore ? (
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
          ) : null}
        </>
      )}
    </div>
  )
}

StatsSetups.propTypes = {
  stats: PropTypes.shape({
    dataCoverage: PropTypes.shape({
      closed: PropTypes.number,
      pctSetup: PropTypes.number,
      minCoverage: PropTypes.number,
      maxMissing: PropTypes.number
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
  }),
  trades: PropTypes.array
}

export default StatsSetups
