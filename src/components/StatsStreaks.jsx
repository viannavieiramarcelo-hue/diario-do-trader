import PropTypes from 'prop-types'

function describeLossStreak(current, expectedMax) {
  if (current === 0) return { text: 'Sem perdas seguidas', tone: 'neutral' }
  if (expectedMax > 0 && current >= expectedMax) {
    return { text: '⚠️ Atingiu o limite esperado', tone: 'danger' }
  }
  if (expectedMax > 0 && current >= expectedMax * 0.7) {
    return { text: 'Próxima do limite', tone: 'warning' }
  }
  return { text: 'Dentro do esperado', tone: 'neutral' }
}

function StatsStreaks({ stats }) {
  if (!stats?.streaks) return null

  const currentLoss =
    stats.streaks?.currentStreak?.type === 'loss' ? stats.streaks.currentStreak.length : 0
  const expectedMaxLoss = Number(stats.streaks?.expectedMaxLossStreak) || 0

  const lossNote = describeLossStreak(currentLoss, expectedMaxLoss)
  
  if (currentLoss === 0 && expectedMaxLoss === 0) return null

  return (
    <div className="pc3-metrics-row" style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <span style={{ color: 'var(--cor-venda)' }}>🔴</span>
        <span style={{ color: 'var(--cor-texto)' }}><strong>Seq. perdas:</strong> {currentLoss} de {expectedMaxLoss} (esperado)</span>
        <span style={{ color: 'var(--cor-texto-suave)' }}>·</span>
        <span style={{ color: lossNote.tone === 'danger' ? 'var(--cor-venda)' : lossNote.tone === 'warning' ? '#eab308' : 'var(--cor-texto-suave)' }}>
          {lossNote.text}
        </span>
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
      expectedMaxLossStreak: PropTypes.number
    })
  }).isRequired
}

export default StatsStreaks
