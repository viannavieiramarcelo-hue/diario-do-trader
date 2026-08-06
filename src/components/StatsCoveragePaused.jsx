import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import './StatsCoveragePaused.css'

/**
 * Estado compacto: métrica pausada ou coletando amostra.
 * Motivo completo no title; sem inflar o card.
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
        className={`stats-cov-gate stats-cov-gate--${variant} is-sample`}
        role="status"
        title={tip || undefined}
      >
        <span className="stats-cov-gate__label">Coletando</span>
        {samplePending.progressLabel ? (
          <span className="stats-cov-gate__progress">{samplePending.progressLabel}</span>
        ) : null}
      </div>
    )
  }

  if (!evaluation || evaluation.ok) return null

  const tip = evaluation.reason || evaluation.ctaHint || 'Complete os registros no Diário'
  const detail =
    variant === 'banner' || variant === 'panel'
      ? evaluation.pendingLabel || 'Dados incompletos'
      : null
  const ctaText =
    evaluation.ctaLabel === 'Completar em 10s' ? 'Completar em 10s' : 'Completar'

  return (
    <div
      className={`stats-cov-gate stats-cov-gate--${variant} is-paused`}
      role="status"
      data-reason={evaluation.code}
      title={tip}
    >
      <span className="stats-cov-gate__label">Pausada</span>
      {detail ? <span className="stats-cov-gate__detail">{detail}</span> : null}
      <button type="button" className="stats-cov-gate__cta" onClick={goDiary} title={tip}>
        {ctaText}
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
