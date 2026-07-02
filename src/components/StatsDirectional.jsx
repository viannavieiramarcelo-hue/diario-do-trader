import PropTypes from 'prop-types'
import { formatCurrency } from '../utils/math/index'
import { DIRECTIONAL_TOOLTIPS } from '../utils/performanceTooltips'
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
      <div className="perf-cons-verdict perf-cons-verdict--neutral" role="status">
        <p className="perf-cons-verdict__title">Amostra baixa</p>
        <p className="perf-cons-verdict__body">
          Precisa de pelo menos {MIN_DIR_SAMPLE} trades por lado para um diagnóstico confiável de edge
          direcional.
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
      <div className="perf-cons-verdict perf-cons-verdict--positive" role="status">
        <p className="perf-cons-verdict__title">Edge direcional identificado</p>
        <p className="perf-cons-verdict__body">
          Seu edge real está em <strong>{winnerLabel}</strong> ({formatCurrency(winnerVal)}) vs{' '}
          <strong>{loserLabel}</strong> ({formatCurrency(loserVal)}). Reduza agressividade no lado fraco
          enquanto investiga a causa.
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
        <div className="perf-cons-verdict perf-cons-verdict--neutral" role="status">
          <p className="perf-cons-verdict__title">Dois lados positivos</p>
          <p className="perf-cons-verdict__body">
            <strong>{dominant}</strong> domina ({formatCurrency(dominantVal)} vs{' '}
            {formatCurrency(otherVal)}). Sistema saudável — escale onde tem mais convicção.
          </p>
        </div>
      )
    }
    return (
      <div className="perf-cons-verdict perf-cons-verdict--neutral" role="status">
        <p className="perf-cons-verdict__title">Equilíbrio entre lados</p>
        <p className="perf-cons-verdict__body">
          Compra e Venda geram resultado parecido — bom sinal de robustez em ambos os regimes.
        </p>
      </div>
    )
  }

  if (bothNegative) {
    return (
      <div className="perf-cons-verdict perf-cons-verdict--negative" role="status">
        <p className="perf-cons-verdict__title">Ambos os lados negativos</p>
        <p className="perf-cons-verdict__body">
          Compra ({formatCurrency(longResult)}) e Venda ({formatCurrency(shortResult)}) estão no vermelho.
          Pare de escalar tamanho e revise setups antes de continuar operando os dois lados.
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
      className={`perf-cons-side perf-cons-side--${tone}`}
      title={lowSample ? `Amostra baixa (${count}/${MIN_DIR_SAMPLE} trades por lado).` : undefined}
    >
      <div className="perf-cons-side__head">
        <span className="perf-cons-side__label">{label}</span>
        <span className="perf-cons-side__count">{count} trades</span>
      </div>

      <span className={`perf-cons-side__pnl perf-cons-side__pnl--${pnlTone}`}>
        {formatCurrency(stats?.result || 0)}
      </span>

      <dl className="perf-cons-side__meta">
        <div className="perf-cons-side__meta-item">
          <dt>Tx. acerto</dt>
          <dd>{winRate != null ? `${winRate}%` : '—'}</dd>
        </div>
        <div className="perf-cons-side__meta-item">
          <dt title={payoffTooltip(payoff)}>Payoff</dt>
          <dd className={`perf-cons-side__payoff perf-cons-side__payoff--${payoffTone}`}>
            {payoff > 0 ? payoff.toFixed(2) : '—'}
          </dd>
        </div>
      </dl>

      {lowSample ? (
        <span className="perf-cons-side__sample" aria-label={`Amostra baixa: ${count} de ${MIN_DIR_SAMPLE} trades`}>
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

function StreaksRail({ currentWin, currentLoss, expectedMaxLoss, nearLossLimit }) {
  const lossMeterPct =
    expectedMaxLoss > 0 ? Math.min(100, Math.round((currentLoss / expectedMaxLoss) * 100)) : 0

  return (
    <section className="perf-cons-streaks" aria-label="Sequências de ganhos e perdas">
      <header className="perf-cons-streaks__head">
        <span className="perf-cons-streaks__title">Sequências</span>
        <span className="perf-cons-streaks__hint">Estado atual vs limite</span>
      </header>

      <div className="perf-cons-streaks__grid">
        <article className="perf-cons-streak perf-cons-streak--win">
          <span className="perf-cons-streak__label">Ganhos seguidos</span>
          <div className="perf-cons-streak__value-row">
            <span
              className={`perf-cons-streak__value ${currentWin > 0 ? 'perf-cons-streak__value--active-win' : ''}`}
            >
              {currentWin}
            </span>
            <span className="perf-cons-streak__unit">trades</span>
          </div>
        </article>

        <article
          className={`perf-cons-streak perf-cons-streak--loss ${nearLossLimit ? 'perf-cons-streak--warn' : ''}`}
        >
          <div className="perf-cons-streak__label-row">
            <span className="perf-cons-streak__label">Perdas</span>
            {nearLossLimit ? (
              <span className="perf-cons-streak__badge">Próximo ao limite</span>
            ) : null}
          </div>
          <div className="perf-cons-streak__value-row">
            <span
              className={`perf-cons-streak__value ${currentLoss > 0 ? 'perf-cons-streak__value--active-loss' : ''}`}
            >
              {currentLoss}
            </span>
            <span className="perf-cons-streak__unit">trades</span>
          </div>
          {expectedMaxLoss > 0 ? (
            <div
              className="perf-cons-streak__meter"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={expectedMaxLoss}
              aria-valuenow={currentLoss}
              aria-label={`Sequência de perdas ${currentLoss} de ${expectedMaxLoss} esperadas`}
            >
              <span className="perf-cons-streak__meter-fill" style={{ width: `${lossMeterPct}%` }} />
            </div>
          ) : null}
          <footer className="perf-cons-streak__foot">
            <span className="perf-cons-streak__foot-label-group">
              <span className="perf-cons-streak__foot-label">Limite esperado</span>
              <span className="perf-cons-streak__foot-value">{expectedMaxLoss || '—'}</span>
            </span>
          </footer>
        </article>
      </div>
    </section>
  )
}

StreaksRail.propTypes = {
  currentWin: PropTypes.number.isRequired,
  currentLoss: PropTypes.number.isRequired,
  expectedMaxLoss: PropTypes.number.isRequired,
  nearLossLimit: PropTypes.bool.isRequired
}

function StatsDirectional({ stats }) {
  if (!stats || !stats.directionalStats) return null

  const longStats = stats.directionalStats.long
  const shortStats = stats.directionalStats.short

  const longPayoff = computePayoff(longStats)
  const shortPayoff = computePayoff(shortStats)

  const currentWin = stats.streaks?.currentStreak?.type === 'win' ? stats.streaks.currentStreak.length : 0
  const currentLoss = stats.streaks?.currentStreak?.type === 'loss' ? stats.streaks.currentStreak.length : 0
  const expectedMaxLoss = Number(stats.streaks?.expectedMaxLossStreak) || 0
  const nearLossLimit = expectedMaxLoss > 0 && currentLoss >= Math.max(1, expectedMaxLoss - 1)

  return (
    <div className="perf-cons">
      <DirectionalVerdict
        longResult={longStats.result || 0}
        shortResult={shortStats.result || 0}
        longCount={longStats.count || 0}
        shortCount={shortStats.count || 0}
      />

      <div className="perf-cons__columns">
        <section className="perf-cons-direction" aria-label="Edge por direção">
          <header className="perf-cons-section-head">
            <span className="perf-cons-section-head__title">Edge por direção</span>
            <span className="perf-cons-section-head__hint">P&L líquido · taxa · payoff</span>
          </header>
          <div className="perf-cons-direction__pane">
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

        <StreaksRail
          currentWin={currentWin}
          currentLoss={currentLoss}
          expectedMaxLoss={expectedMaxLoss}
          nearLossLimit={nearLossLimit}
        />
      </div>
    </div>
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
      expectedMaxLossStreak: PropTypes.number
    })
  }).isRequired
}

export default StatsDirectional
