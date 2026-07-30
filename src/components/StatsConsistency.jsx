import PropTypes from 'prop-types'
import { formatCurrency } from '../utils/math/index'
import './StatsConsistency.css'

const MIN_DIR_SAMPLE = 8

const PAYOFF_TOOLTIP =
  'Ganho médio ÷ perda média no lado (R$). Acima de 1,0 o ganho cobre a perda média.'

const payoffStatus = (value) => {
  if (!Number.isFinite(value) || value <= 0) return 'neutral'
  if (value < 1) return 'negative'
  if (value < 1.5) return 'neutral'
  return 'positive'
}

const payoffTooltip = (value) =>
  value < 1
    ? `${PAYOFF_TOOLTIP}\nAbaixo de 1,0: perdas médias superam ganhos.`
    : value >= 1.5
      ? `${PAYOFF_TOOLTIP}\nRelação saudável neste lado.`
      : PAYOFF_TOOLTIP

const resultTone = (value) => (value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral')

function formatWinRateSide(stats) {
  const count = Number(stats?.count) || 0
  if (count <= 0) return null
  const wins = Number(stats?.wins) || 0
  const rounded = Math.round((wins / count) * 1000) / 10
  return Number.isInteger(rounded) ? String(Math.trunc(rounded)) : rounded.toFixed(1)
}

function computePayoff(stats) {
  const avgWin =
    stats.wins > 0 && stats.totalWins ? Math.abs(stats.totalWins / stats.wins) : 0
  const avgLoss =
    stats.losses > 0 && stats.totalLosses ? Math.abs(stats.totalLosses / stats.losses) : 0
  return avgLoss > 0 ? Math.abs(avgWin / avgLoss) : 0
}

function DirectionalVerdict({ longResult, shortResult, longCount, shortCount }) {
  const lAbs = Math.abs(longResult || 0)
  const sAbs = Math.abs(shortResult || 0)
  const lOk = longCount >= MIN_DIR_SAMPLE
  const sOk = shortCount >= MIN_DIR_SAMPLE

  if (!lOk && !sOk) {
    return (
      <div className="stats-cons__verdict stats-cons__verdict--neutral" role="status">
        <p className="stats-cons__verdict-title">Amostra baixa</p>
        <p className="stats-cons__verdict-body">
          Precisa de pelo menos {MIN_DIR_SAMPLE} trades por lado para um diagnóstico confiável de
          edge direcional.
        </p>
      </div>
    )
  }

  const longPositive = longResult > 0
  const shortPositive = shortResult > 0
  const bothPositive = longPositive && shortPositive
  const bothNegative = !longPositive && !shortPositive && (longResult < 0 || shortResult < 0)

  if (longPositive !== shortPositive && (longResult !== 0 || shortResult !== 0)) {
    const winnerLabel = longPositive ? 'COMPRA' : 'VENDA'
    const loserLabel = longPositive ? 'VENDA' : 'COMPRA'
    const winnerVal = longPositive ? longResult : shortResult
    const loserVal = longPositive ? shortResult : longResult
    return (
      <div className="stats-cons__verdict stats-cons__verdict--positive" role="status">
        <p className="stats-cons__verdict-title">Edge direcional identificado</p>
        <p className="stats-cons__verdict-body">
          Seu edge real está em <strong>{winnerLabel}</strong> ({formatCurrency(winnerVal)}) vs{' '}
          <strong>{loserLabel}</strong> ({formatCurrency(loserVal)}). Reduza agressividade no lado
          fraco enquanto investiga a causa.
        </p>
      </div>
    )
  }

  if (bothPositive && lAbs + sAbs > 0) {
    const diff = Math.abs(lAbs - sAbs)
    const dominance = diff / Math.max(lAbs, sAbs)
    if (dominance >= 0.25) {
      const dominant = lAbs > sAbs ? 'COMPRA' : 'VENDA'
      const dominantVal = lAbs > sAbs ? longResult : shortResult
      const otherVal = lAbs > sAbs ? shortResult : longResult
      return (
        <div className="stats-cons__verdict stats-cons__verdict--neutral" role="status">
          <p className="stats-cons__verdict-title">Dois lados positivos</p>
          <p className="stats-cons__verdict-body">
            <strong>{dominant}</strong> domina ({formatCurrency(dominantVal)} vs{' '}
            {formatCurrency(otherVal)}). Sistema saudável — escale onde tem mais convicção.
          </p>
        </div>
      )
    }
    return (
      <div className="stats-cons__verdict stats-cons__verdict--neutral" role="status">
        <p className="stats-cons__verdict-title">Equilíbrio entre lados</p>
        <p className="stats-cons__verdict-body">
          Compra e Venda geram resultado parecido — bom sinal de robustez em ambos os regimes.
        </p>
      </div>
    )
  }

  if (bothNegative) {
    return (
      <div className="stats-cons__verdict stats-cons__verdict--negative" role="status">
        <p className="stats-cons__verdict-title">Ambos os lados negativos</p>
        <p className="stats-cons__verdict-body">
          Compra ({formatCurrency(longResult)}) e Venda ({formatCurrency(shortResult)}) estão no
          vermelho. Pare de escalar tamanho e revise setups antes de continuar operando os dois
          lados.
        </p>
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

function DirectionSide({ label, tone, stats, payoff, payoffTone }) {
  const count = Number(stats?.count) || 0
  const winRate = formatWinRateSide(stats)
  const lowSample = count > 0 && count < MIN_DIR_SAMPLE
  const pnlTone = resultTone(stats?.result || 0)

  return (
    <div
      className={`stats-cons__side stats-cons__side--${tone}`}
      title={lowSample ? `Amostra baixa (${count}/${MIN_DIR_SAMPLE} trades por lado).` : undefined}
    >
      <div className="stats-cons__side-head">
        <span className="stats-cons__side-label">{label}</span>
        <span className="stats-cons__side-count">{count} trades</span>
      </div>

      <span className={`stats-cons__side-pnl stats-cons__side-pnl--${pnlTone}`}>
        {formatCurrency(stats?.result || 0)}
      </span>

      <dl className="stats-cons__side-meta">
        <div className="stats-cons__side-meta-item">
          <dt>Tx. acerto</dt>
          <dd>{winRate != null ? `${winRate}%` : '—'}</dd>
        </div>
        <div className="stats-cons__side-meta-item">
          <dt title={payoffTooltip(payoff)}>Payoff</dt>
          <dd className={`stats-cons__payoff stats-cons__payoff--${payoffTone}`}>
            {payoff > 0 ? payoff.toFixed(2) : '—'}
          </dd>
        </div>
      </dl>

      {lowSample ? (
        <span
          className="stats-cons__side-sample"
          aria-label={`Amostra baixa: ${count} de ${MIN_DIR_SAMPLE} trades`}
        >
          N&lt;{MIN_DIR_SAMPLE}
        </span>
      ) : null}
    </div>
  )
}

DirectionSide.propTypes = {
  label: PropTypes.string.isRequired,
  tone: PropTypes.oneOf(['long', 'short']).isRequired,
  stats: PropTypes.object.isRequired,
  payoff: PropTypes.number.isRequired,
  payoffTone: PropTypes.string.isRequired
}

function StreaksPanel({ currentWin, currentLoss, expectedMaxLoss, nearLossLimit }) {
  const lossMeterPct =
    expectedMaxLoss > 0 ? Math.min(100, Math.round((currentLoss / expectedMaxLoss) * 100)) : 0

  return (
    <section className="stats-cons__streaks" aria-label="Sequências de ganhos e perdas">
      <header className="stats-cons__panel-head">
        <span className="stats-cons__panel-title">Sequências</span>
        <span className="stats-cons__panel-hint">Estado atual vs limite</span>
      </header>

      <div className="stats-cons__streaks-grid">
        <article className="stats-cons__streak stats-cons__streak--win">
          <span className="stats-cons__streak-label">Ganhos seguidos</span>
          <div className="stats-cons__streak-value-row">
            <span
              className={`stats-cons__streak-value ${currentWin > 0 ? 'is-active-win' : ''}`}
            >
              {currentWin}
            </span>
            <span className="stats-cons__streak-unit">trades</span>
          </div>
        </article>

        <article
          className={`stats-cons__streak stats-cons__streak--loss ${nearLossLimit ? 'is-warn' : ''}`}
        >
          <div className="stats-cons__streak-label-row">
            <span className="stats-cons__streak-label">Perdas</span>
            {nearLossLimit ? (
              <span className="stats-cons__streak-badge">Próximo ao limite</span>
            ) : null}
          </div>
          <div className="stats-cons__streak-value-row">
            <span
              className={`stats-cons__streak-value ${currentLoss > 0 ? 'is-active-loss' : ''}`}
            >
              {currentLoss}
            </span>
            <span className="stats-cons__streak-unit">trades</span>
          </div>
          {expectedMaxLoss > 0 ? (
            <div
              className="stats-cons__streak-meter"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={expectedMaxLoss}
              aria-valuenow={currentLoss}
              aria-label={`Sequência de perdas ${currentLoss} de ${expectedMaxLoss} esperadas`}
            >
              <span
                className="stats-cons__streak-meter-fill"
                style={{ width: `${lossMeterPct}%` }}
              />
            </div>
          ) : null}
          <footer className="stats-cons__streak-foot">
            <span>Limite esperado</span>
            <strong>{expectedMaxLoss || '—'}</strong>
          </footer>
        </article>
      </div>
    </section>
  )
}

StreaksPanel.propTypes = {
  currentWin: PropTypes.number.isRequired,
  currentLoss: PropTypes.number.isRequired,
  expectedMaxLoss: PropTypes.number.isRequired,
  nearLossLimit: PropTypes.bool.isRequired
}

/**
 * Performance & Consistência — veredito direcional, edge por lado e sequências.
 */
function StatsConsistency({ stats }) {
  if (!stats?.directionalStats) return null

  const longStats = stats.directionalStats.long
  const shortStats = stats.directionalStats.short
  const longPayoff = computePayoff(longStats)
  const shortPayoff = computePayoff(shortStats)

  const currentWin =
    stats.streaks?.currentStreak?.type === 'win' ? stats.streaks.currentStreak.length : 0
  const currentLoss =
    stats.streaks?.currentStreak?.type === 'loss' ? stats.streaks.currentStreak.length : 0
  const expectedMaxLoss = Number(stats.streaks?.expectedMaxLossStreak) || 0
  const nearLossLimit = expectedMaxLoss > 0 && currentLoss >= Math.max(1, expectedMaxLoss - 1)

  return (
    <div className="bento-card stats-cons">
      <div className="bento-card-header">
        <span className="bento-card-title">Performance &amp; Consistência</span>
      </div>

      <DirectionalVerdict
        longResult={longStats.result || 0}
        shortResult={shortStats.result || 0}
        longCount={longStats.count || 0}
        shortCount={shortStats.count || 0}
      />

      <div className="stats-cons__grid">
        <section className="stats-cons__direction" aria-label="Edge por direção">
          <header className="stats-cons__panel-head">
            <span className="stats-cons__panel-title">Edge por direção</span>
            <span className="stats-cons__panel-hint">P&amp;L líquido · taxa · payoff</span>
          </header>
          <div className="stats-cons__direction-pane">
            <DirectionSide
              label="Compra"
              tone="long"
              stats={longStats}
              payoff={longPayoff}
              payoffTone={payoffStatus(longPayoff)}
            />
            <DirectionSide
              label="Venda"
              tone="short"
              stats={shortStats}
              payoff={shortPayoff}
              payoffTone={payoffStatus(shortPayoff)}
            />
          </div>
        </section>

        <StreaksPanel
          currentWin={currentWin}
          currentLoss={currentLoss}
          expectedMaxLoss={expectedMaxLoss}
          nearLossLimit={nearLossLimit}
        />
      </div>
    </div>
  )
}

StatsConsistency.propTypes = {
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
      expectedMaxLossStreak: PropTypes.number
    })
  })
}

export default StatsConsistency
