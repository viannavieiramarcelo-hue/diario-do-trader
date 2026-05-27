import PropTypes from 'prop-types'
import { formatCurrency } from '../utils/math/index'
import { DIRECTIONAL_TOOLTIPS } from '../utils/performanceTooltips'
import StatsStreaks from './StatsStreaks'
import './StatsDirectional.css'

const MIN_DIR_SAMPLE = 8

const payoffStatus = (value) => {
  if (!Number.isFinite(value) || value <= 0) return 'neutral'
  if (value < 1) return 'negative'
  if (value < 1.5) return 'neutral'
  return 'positive'
}

const payoffTooltip = (value) =>
  value < 1
    ? `${DIRECTIONAL_TOOLTIPS.payoff}\nAbaixo de 1,0: perdas médias superam ganhos.`
    : value >= 1.5
      ? `${DIRECTIONAL_TOOLTIPS.payoff}\nRelação saudável neste lado.`
      : DIRECTIONAL_TOOLTIPS.payoff

/**
 * Banner de veredito direcional: aponta qual lado tem edge real
 * comparando P&L absoluto e diferença mínima de 25%.
 */
function DirectionalVerdict({ longResult, shortResult, longCount, shortCount }) {
  const lAbs = Math.abs(longResult || 0)
  const sAbs = Math.abs(shortResult || 0)
  const lOk = longCount >= MIN_DIR_SAMPLE
  const sOk = shortCount >= MIN_DIR_SAMPLE

  if (!lOk && !sOk) {
    return (
      <div className="pc3-verdict pc3-verdict--neutral" role="status">
        <span className="pc3-verdict__tag">Amostra baixa</span>
        <span className="pc3-verdict__text">
          Precisa de pelo menos {MIN_DIR_SAMPLE} trades por lado para um diagnóstico confiável de
          edge direcional.
        </span>
      </div>
    )
  }

  const longPositive = longResult > 0
  const shortPositive = shortResult > 0
  const bothPositive = longPositive && shortPositive
  const bothNegative = !longPositive && !shortPositive && (longResult < 0 || shortResult < 0)

  // Caso 1: um lado positivo, outro negativo → edge claro
  if (longPositive !== shortPositive && (longResult !== 0 || shortResult !== 0)) {
    const winnerLabel = longPositive ? 'COMPRA' : 'VENDA'
    const loserLabel = longPositive ? 'VENDA' : 'COMPRA'
    const winnerVal = longPositive ? longResult : shortResult
    const loserVal = longPositive ? shortResult : longResult
    return (
      <div className="pc3-verdict pc3-verdict--positive" role="status">
        <span className="pc3-verdict__tag">Edge direcional</span>
        <span className="pc3-verdict__text">
          Seu edge real está em <strong>{winnerLabel}</strong> ({formatCurrency(winnerVal)}) vs{' '}
          <strong>{loserLabel}</strong> ({formatCurrency(loserVal)}). Considere reduzir
          agressividade no lado fraco enquanto investiga a causa.
        </span>
      </div>
    )
  }

  // Caso 2: ambos positivos → veredito por dominância (>25%)
  if (bothPositive && lAbs + sAbs > 0) {
    const diff = Math.abs(lAbs - sAbs)
    const dominance = diff / Math.max(lAbs, sAbs)
    if (dominance >= 0.25) {
      const dominant = lAbs > sAbs ? 'COMPRA' : 'VENDA'
      const dominantVal = lAbs > sAbs ? longResult : shortResult
      const otherVal = lAbs > sAbs ? shortResult : longResult
      return (
        <div className="pc3-verdict pc3-verdict--neutral" role="status">
          <span className="pc3-verdict__tag">Dois lados positivos</span>
          <span className="pc3-verdict__text">
            <strong>{dominant}</strong> domina ({formatCurrency(dominantVal)} vs{' '}
            {formatCurrency(otherVal)}). Sistema saudável — escala onde tem mais convicção.
          </span>
        </div>
      )
    }
    return (
      <div className="pc3-verdict pc3-verdict--neutral" role="status">
        <span className="pc3-verdict__tag">Equilíbrio</span>
        <span className="pc3-verdict__text">
          Compra e Venda geram resultado parecido — bom sinal de robustez do sistema em ambos os
          regimes.
        </span>
      </div>
    )
  }

  // Caso 3: ambos negativos
  if (bothNegative) {
    return (
      <div className="pc3-verdict pc3-verdict--negative" role="status">
        <span className="pc3-verdict__tag">Ambos os lados negativos</span>
        <span className="pc3-verdict__text">
          Compra ({formatCurrency(longResult)}) e Venda ({formatCurrency(shortResult)}) estão no
          vermelho. Pare de escalar, revise setups e tamanho antes de continuar.
        </span>
      </div>
    )
  }

  return null
}

DirectionalVerdict.propTypes = {
  longResult: PropTypes.number.isRequired,
  shortResult: PropTypes.number.isRequired,
  longCount: PropTypes.number.isRequired,
  shortCount: PropTypes.number.isRequired
}

function StatsDirectional({ stats }) {
  if (!stats || !stats.directionalStats) return null

  const longStats = stats.directionalStats.long
  const shortStats = stats.directionalStats.short

  const totalDirTrades = longStats.count + shortStats.count
  const longPct = totalDirTrades > 0 ? Math.round((longStats.count / totalDirTrades) * 100) : 0
  const shortPct = totalDirTrades > 0 ? Math.round((shortStats.count / totalDirTrades) * 100) : 0

  const longWinRate =
    longStats.winRate != null
      ? Math.round(longStats.winRate)
      : (() => {
          const decisive = longStats.wins + longStats.losses
          return decisive > 0 ? Math.round((longStats.wins / decisive) * 100) : 0
        })()
  const shortWinRate =
    shortStats.winRate != null
      ? Math.round(shortStats.winRate)
      : (() => {
          const decisive = shortStats.wins + shortStats.losses
          return decisive > 0 ? Math.round((shortStats.wins / decisive) * 100) : 0
        })()

  // Calculate average win (from wins only, always positive)
  const longAvgWin =
    longStats.wins > 0 && longStats.totalWins ? Math.abs(longStats.totalWins / longStats.wins) : 0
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

  const longPayoffStatus = payoffStatus(longPayoff)
  const shortPayoffStatus = payoffStatus(shortPayoff)

  return (
    <>
      <DirectionalVerdict
        longResult={longStats.result || 0}
        shortResult={shortStats.result || 0}
        longCount={longStats.count || 0}
        shortCount={shortStats.count || 0}
      />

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
          <div className={`pc3-dir-result ${longStats.result >= 0 ? 'positive' : 'negative'}`}>
            {formatCurrency(longStats.result)}
          </div>
          <div className="pc3-metrics-row pc3-collapsible">
            <div
              className={`pc3-metric pc3-metric--payoff pc3-metric--${longPayoffStatus}`}
              title={payoffTooltip(longPayoff)}
            >
              <span className="pc3-m-label">Payoff</span>
              <span
                className={`pc3-m-value pc3-payoff-value pc3-payoff-value--${longPayoffStatus}`}
              >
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
              <span className="pc3-m-value positive">{formatCurrency(longAvgWin)}</span>
            </div>
            <div className="pc3-metric">
              <span className="pc3-m-label">Média Perda</span>
              <span className="pc3-m-value negative">{formatCurrency(-longAvgLoss)}</span>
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
          <div className={`pc3-dir-result ${shortStats.result >= 0 ? 'positive' : 'negative'}`}>
            {formatCurrency(shortStats.result)}
          </div>
          <div className="pc3-metrics-row pc3-collapsible">
            <div
              className={`pc3-metric pc3-metric--payoff pc3-metric--${shortPayoffStatus}`}
              title={payoffTooltip(shortPayoff)}
            >
              <span className="pc3-m-label">Payoff</span>
              <span
                className={`pc3-m-value pc3-payoff-value pc3-payoff-value--${shortPayoffStatus}`}
              >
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
              <span className="pc3-m-value positive">{formatCurrency(shortAvgWin)}</span>
            </div>
            <div className="pc3-metric">
              <span className="pc3-m-label">Média Perda</span>
              <span className="pc3-m-value negative">{formatCurrency(-shortAvgLoss)}</span>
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
