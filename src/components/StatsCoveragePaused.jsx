import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, NotebookPen } from 'lucide-react'
import './StatsCoveragePaused.css'

/**
 * Estado de métrica pausada por cobertura insuficiente / drift qualitativo.
 * CTA leva ao Diário com filtro de incompletos.
 */
export default function StatsCoveragePaused({
  evaluation,
  variant = 'card',
  samplePending = null
}) {
  const navigate = useNavigate()

  if (samplePending) {
    return (
      <div className={`stats-cov-paused stats-cov-paused--${variant}`} role="status">
        <p className="stats-cov-paused__eyebrow">Coletando amostra</p>
        <p className="stats-cov-paused__title">{samplePending.title}</p>
        {samplePending.reason ? (
          <p className="stats-cov-paused__reason">{samplePending.reason}</p>
        ) : null}
        {samplePending.progressLabel ? (
          <p className="stats-cov-paused__progress">{samplePending.progressLabel}</p>
        ) : null}
      </div>
    )
  }

  if (!evaluation || evaluation.ok) return null

  const goDiary = () => {
    navigate('/', { state: { focusOnIncomplete: true, fromStatsPage: true } })
  }

  return (
    <div
      className={`stats-cov-paused stats-cov-paused--${variant}`}
      role="status"
      data-reason={evaluation.code}
    >
      <div className="stats-cov-paused__icon" aria-hidden="true">
        <AlertTriangle size={variant === 'inline' ? 14 : 18} strokeWidth={2} />
      </div>
      <div className="stats-cov-paused__copy">
        <p className="stats-cov-paused__eyebrow">Métrica pausada</p>
        <p className="stats-cov-paused__title">{evaluation.title}</p>
        {variant !== 'inline' ? (
          <p className="stats-cov-paused__reason">{evaluation.reason}</p>
        ) : (
          <p className="stats-cov-paused__reason stats-cov-paused__reason--short">
            {evaluation.pendingLabel || evaluation.ctaHint}
          </p>
        )}
      </div>
      <button type="button" className="stats-cov-paused__cta" onClick={goDiary}>
        <NotebookPen size={14} aria-hidden="true" />
        <span>{evaluation.ctaLabel}</span>
      </button>
      {variant !== 'inline' ? (
        <p className="stats-cov-paused__hint">{evaluation.ctaHint}</p>
      ) : null}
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
  variant: PropTypes.oneOf(['card', 'panel', 'inline', 'banner']),
  samplePending: PropTypes.shape({
    title: PropTypes.string.isRequired,
    reason: PropTypes.string,
    progressLabel: PropTypes.string
  })
}
