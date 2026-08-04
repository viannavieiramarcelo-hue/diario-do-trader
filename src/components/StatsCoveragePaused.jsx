import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import './StatsCoveragePaused.css'

function shortPausedLabel(evaluation) {
  if (!evaluation) return 'Cobertura insuficiente'
  if (evaluation.code === 'trailing_gap' || evaluation.code === 'recent_drift') {
    return 'Registros recentes incompletos'
  }
  if (evaluation.code === 'global_low') {
    return evaluation.pendingLabel || 'Cobertura insuficiente'
  }
  if (evaluation.code === 'no_sample') {
    return 'Sem amostra válida'
  }
  return evaluation.pendingLabel || 'Cobertura insuficiente'
}

function parseProgress(label) {
  const match = String(label || '').match(/(\d+)\s*de\s*(\d+)/i)
  if (!match) return null
  return { current: match[1], required: match[2] }
}

/**
 * Gate visual premium para métrica pausada / coletando.
 * Mantém hierarquia de readout (mono) do Cockpit; motivo no title.
 */
export default function StatsCoveragePaused({
  evaluation,
  variant = 'inline',
  samplePending = null,
  unit = ''
}) {
  const navigate = useNavigate()

  const goDiary = (event) => {
    event?.stopPropagation?.()
    navigate('/', { state: { focusOnIncomplete: true, fromStatsPage: true } })
  }

  if (samplePending) {
    const progress = parseProgress(samplePending.progressLabel)
    const tip = [samplePending.reason, samplePending.progressLabel].filter(Boolean).join(' · ')

    return (
      <div
        className={`stats-cov-gate stats-cov-gate--${variant} stats-cov-gate--sample`}
        role="status"
        title={tip || undefined}
      >
        <div className="stats-cov-gate__readout">
          {progress ? (
            <>
              <span className="stats-cov-gate__num">{progress.current}</span>
              <span className="stats-cov-gate__den">/{progress.required}</span>
            </>
          ) : (
            <span className="stats-cov-gate__ghost">···</span>
          )}
        </div>
        <span className="stats-cov-gate__badge stats-cov-gate__badge--sample">Sample</span>
      </div>
    )
  }

  if (!evaluation || evaluation.ok) return null

  const detail = shortPausedLabel(evaluation)
  const tip = evaluation.reason || evaluation.ctaHint || detail
  const ghost = unit === '%' ? '——' : '—.——'

  return (
    <div
      className={`stats-cov-gate stats-cov-gate--${variant} stats-cov-gate--hold`}
      role="status"
      data-reason={evaluation.code}
      title={tip}
    >
      <div className="stats-cov-gate__readout" aria-hidden="true">
        <span className="stats-cov-gate__ghost">{ghost}</span>
        {unit ? <span className="stats-cov-gate__unit">{unit}</span> : null}
      </div>

      <div className="stats-cov-gate__meta">
        <span className="stats-cov-gate__badge">Hold</span>
        {(variant === 'banner' || variant === 'panel') && (
          <span className="stats-cov-gate__detail">{detail}</span>
        )}
        <button type="button" className="stats-cov-gate__action" onClick={goDiary} title={tip}>
          <span>Completar</span>
          <ArrowUpRight size={12} strokeWidth={2.25} aria-hidden="true" />
        </button>
      </div>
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
  }),
  unit: PropTypes.string
}
