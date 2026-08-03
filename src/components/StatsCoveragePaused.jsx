import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import './StatsCoveragePaused.css'

function shortPausedLabel(evaluation) {
  if (!evaluation) return 'Pausada'
  if (evaluation.code === 'trailing_gap' || evaluation.code === 'recent_drift') {
    return 'Dados recentes incompletos'
  }
  if (evaluation.code === 'global_low') {
    return evaluation.pendingLabel || 'Cobertura insuficiente'
  }
  if (evaluation.code === 'no_sample') {
    return 'Sem dados'
  }
  return evaluation.pendingLabel || 'Pausada'
}

/**
 * Estado minimalista de métrica pausada / coletando.
 * Motivo completo vai no title (hover); CTA é um link discreto.
 */
export default function StatsCoveragePaused({
  evaluation,
  variant = 'inline',
  samplePending = null
}) {
  const navigate = useNavigate()

  const goDiary = (event) => {
    event?.stopPropagation?.()
    navigate('/', { state: { focusOnIncomplete: true, fromStatsPage: true } })
  }

  if (samplePending) {
    const tip = [samplePending.reason, samplePending.progressLabel].filter(Boolean).join(' · ')
    return (
      <div
        className={`stats-cov-paused stats-cov-paused--${variant} stats-cov-paused--sample`}
        role="status"
        title={tip || undefined}
      >
        <span className="stats-cov-paused__status">Coletando</span>
        {samplePending.progressLabel ? (
          <span className="stats-cov-paused__value">{samplePending.progressLabel}</span>
        ) : null}
      </div>
    )
  }

  if (!evaluation || evaluation.ok) return null

  const statusLine = shortPausedLabel(evaluation)
  const tip = evaluation.reason || evaluation.ctaHint || statusLine

  return (
    <div
      className={`stats-cov-paused stats-cov-paused--${variant}`}
      role="status"
      data-reason={evaluation.code}
      title={tip}
    >
      <div className="stats-cov-paused__main">
        <span className="stats-cov-paused__status">Pausada</span>
        {variant === 'banner' || variant === 'panel' ? (
          <span className="stats-cov-paused__detail">{statusLine}</span>
        ) : null}
      </div>
      <button type="button" className="stats-cov-paused__cta" onClick={goDiary} title={tip}>
        Completar
      </button>
    </div>
  )
}

StatsCoveragePaused.propTypes = {
  evaluation: PropTypes.shape({
    ok: PropTypes.bool,
    code: PropTypes.string,
    title: PropTypes.string,
    reason: PropTypes.string,
    pendingLabel: PropTypes.string,
    ctaLabel: PropTypes.string,
    ctaHint: PropTypes.string
  }),
  variant: PropTypes.oneOf(['inline', 'row', 'banner', 'panel']),
  samplePending: PropTypes.shape({
    title: PropTypes.string,
    reason: PropTypes.string,
    progressLabel: PropTypes.string
  })
}
