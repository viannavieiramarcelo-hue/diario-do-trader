import PropTypes from 'prop-types'

function StatsStreaks({ stats }) {
  if (!stats?.streaks) return null

  const currentWin = stats.streaks?.currentStreak?.type === 'win' ? stats.streaks.currentStreak.length : 0
  const currentLoss = stats.streaks?.currentStreak?.type === 'loss' ? stats.streaks.currentStreak.length : 0
  const maxWin = Number(stats.streaks?.maxWinStreak) || 0
  const expectedMaxLoss = Number(stats.streaks?.expectedMaxLossStreak) || 0

  if (currentWin === 0 && currentLoss === 0 && maxWin === 0 && expectedMaxLoss === 0) return null

  return (
    <div className="pc3-dir-grid" style={{ marginTop: '16px' }}>
      <div className="pc3-dir-block long">
        <div className="pc3-dir-header">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
          </svg>
          <span className="pc3-dir-label">SEQ. GANHOS</span>
        </div>
        <div className={`pc3-dir-result ${currentWin > 0 ? 'positive' : ''}`}>
          {currentWin}
        </div>
        <div className="pc3-metrics-row">
          <div className="pc3-metric">
            <span className="pc3-m-label">Recorde Histórico</span>
            <span className="pc3-m-value">{maxWin}</span>
          </div>
        </div>
      </div>

      <div className="pc3-dir-block short">
        <div className="pc3-dir-header">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <polyline points="23 18 13.5 8.5 8.5 13.5 1 6"></polyline>
          </svg>
          <span className="pc3-dir-label">SEQ. PERDAS</span>
        </div>
        <div className={`pc3-dir-result ${currentLoss > 0 ? 'negative' : ''}`}>
          {currentLoss}
        </div>
        <div className="pc3-metrics-row">
          <div className="pc3-metric">
            <span className="pc3-m-label">Limite Esperado</span>
            <span className="pc3-m-value">{expectedMaxLoss}</span>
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
      expectedMaxLossStreak: PropTypes.number
    })
  }).isRequired
}

export default StatsStreaks
