import PropTypes from 'prop-types'
import './StatsStreaks.css'

/**
 * Microcopy dinâmica para a sequência atual.
 * Retorna { text, tone } ou null para silenciar.
 */
function describeWinStreak(current, avg, max) {
  if (current === 0) {
    return { text: 'Sem sequência ativa', tone: 'muted' }
  }
  if (max > 0 && current >= max) {
    return { text: `Igualou seu recorde (${max})`, tone: 'positive' }
  }
  if (avg > 0 && current > avg * 1.3) {
    return { text: `Acima da sua média (~${avg})`, tone: 'positive' }
  }
  if (avg > 0 && current < avg * 0.7) {
    return { text: `Abaixo da sua média (~${avg})`, tone: 'muted' }
  }
  return { text: 'Em linha com sua média', tone: 'muted' }
}

function describeLossStreak(current, avg, expectedMax) {
  if (current === 0) return null
  if (expectedMax > 0 && current >= expectedMax) {
    return {
      text: `⚠️ Atingiu o limite estatístico (${expectedMax}) — considere reduzir tamanho`,
      tone: 'danger'
    }
  }
  if (expectedMax > 0 && current >= expectedMax * 0.7) {
    return {
      text: `Próxima do limite esperado (${expectedMax})`,
      tone: 'warning'
    }
  }
  if (avg > 0 && current > avg * 1.3) {
    return { text: `Acima da sua média (~${avg})`, tone: 'warning' }
  }
  return { text: 'Faz parte da matemática do sistema', tone: 'muted' }
}

function StatsStreaks({ stats }) {
  if (!stats?.streaks) return null

  const currentWin =
    stats.streaks?.currentStreak?.type === 'win' ? stats.streaks.currentStreak.length : 0
  const currentLoss =
    stats.streaks?.currentStreak?.type === 'loss' ? stats.streaks.currentStreak.length : 0

  const avgWin = Number(stats.streaks?.avgWinStreak) || 0
  const maxWin = Number(stats.streaks?.maxWinStreak) || 0
  const avgLoss = Number(stats.streaks?.avgLossStreak) || 0
  const expectedMaxLoss = Number(stats.streaks?.expectedMaxLossStreak) || 0

  const winNote = describeWinStreak(currentWin, avgWin, maxWin)
  const lossNote = describeLossStreak(currentLoss, avgLoss, expectedMaxLoss)

  return (
    <div className="pc3-streaks pc3-collapsible">
      <div className="pc3-streak-col win">
        <div className="pc3-streak-header">
          <svg
            className="pc3-streak-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
            <polyline points="17 6 23 6 23 12"></polyline>
          </svg>
          <span className="pc3-streak-title">Ganhos</span>
        </div>
        <div className="pc3-streak-stats">
          <div className="pc3-streak-stat">
            <span className="pc3-ss-val positive">{currentWin}</span>
            <span className="pc3-ss-lbl">Atual</span>
          </div>
          <div className="pc3-streak-stat">
            <span className="pc3-ss-val">{stats.streaks?.maxWinStreak || 0}</span>
            <span className="pc3-ss-lbl">Máx</span>
          </div>
          <div className="pc3-streak-stat">
            <span className="pc3-ss-val">{stats.streaks?.avgWinStreak || 0}</span>
            <span className="pc3-ss-lbl">Média</span>
          </div>
        </div>
        {winNote && (
          <span className={`pc3-streak-note pc3-streak-note--${winNote.tone}`}>{winNote.text}</span>
        )}
      </div>

      <div className="pc3-streak-divider"></div>

      <div className="pc3-streak-col loss">
        <div className="pc3-streak-header">
          <svg
            className="pc3-streak-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline>
            <polyline points="17 18 23 18 23 12"></polyline>
          </svg>
          <span className="pc3-streak-title">Perdas</span>
        </div>
        <div className="pc3-streak-stats">
          <div className="pc3-streak-stat">
            <span className="pc3-ss-val negative">{currentLoss}</span>
            <span className="pc3-ss-lbl">Atual</span>
          </div>
          <div className="pc3-streak-stat">
            <span className="pc3-ss-val">{stats.streaks?.maxLossStreak || 0}</span>
            <span className="pc3-ss-lbl">Máx</span>
          </div>
          <div className="pc3-streak-stat">
            <span className="pc3-ss-val">{stats.streaks?.avgLossStreak || 0}</span>
            <span className="pc3-ss-lbl">Média</span>
          </div>
        </div>
        {lossNote && (
          <span className={`pc3-streak-note pc3-streak-note--${lossNote.tone}`}>
            {lossNote.text}
          </span>
        )}
      </div>

      <div className="pc3-streak-divider"></div>

      <div className="pc3-streak-col risk">
        <div className="pc3-streak-header">
          <svg
            className="pc3-streak-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
          <span className="pc3-streak-title">Risco</span>
        </div>
        <div className="pc3-streak-stats">
          <div
            className="pc3-streak-stat full"
            title="Cálculo que projeta a pior sequência de perdas provável com 95% de confiança.

💡 Dica: Estatisticamente, é normal que você tenha essa sequência de perdas. Se acontecer, não se desespere, faz parte da matemática do seu sistema."
          >
            <span className="pc3-ss-val danger">{stats.streaks?.expectedMaxLossStreak || 0}</span>
            <span className="pc3-ss-lbl">Máx Esperado (95%)</span>
          </div>
        </div>
      </div>
    </div>
  )
}

StatsStreaks.propTypes = {
  stats: PropTypes.shape({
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

export default StatsStreaks
