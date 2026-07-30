import { useMemo } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  Info,
  ShieldAlert,
  TrendingDown
} from 'lucide-react'
import { buildNextActions } from '../utils/math/index'
import './StatsNextActions.css'

function toneIcon(tone) {
  switch (tone) {
    case 'danger':
      return AlertTriangle
    case 'warning':
      return TrendingDown
    case 'positive':
      return ShieldAlert
    default:
      return Info
  }
}

function handleCtaNavigate(navigate, cta) {
  if (!cta?.action) return
  const { action } = cta
  if (action.startsWith('go-diary-direction-')) {
    const direction = action.endsWith('long') ? 'long' : 'short'
    navigate('/', { state: { filterDirection: direction, fromStatsPage: true } })
    return
  }
  if (action.startsWith('go-diary-setup:')) {
    const setupName = action.slice('go-diary-setup:'.length)
    navigate('/', { state: { filterSetup: setupName, fromStatsPage: true } })
    return
  }
  if (action === 'go-diary-uncategorized') {
    navigate('/', { state: { focusOnIncomplete: true, fromStatsPage: true } })
  }
}

function AlertCard({ action, featured = false, onCta }) {
  const tone = action.tone || 'neutral'
  const Icon = toneIcon(tone)

  return (
    <article
      className={[
        'cockpit-alert-card',
        `cockpit-alert-card--${tone}`,
        featured ? 'cockpit-alert-card--featured' : null
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="cockpit-alert-card__icon" aria-hidden>
        <Icon size={featured ? 20 : 18} strokeWidth={2} />
      </div>
      <div className="cockpit-alert-card__body">
        <h3 className="cockpit-alert-card__title">{action.title}</h3>
        <p className="cockpit-alert-card__detail">{action.detail}</p>
      </div>
      {action.cta ? (
        <button
          type="button"
          className="cockpit-alert-card__cta"
          onClick={() => onCta?.(action.cta)}
          aria-label={action.cta.label}
        >
          {action.cta.label}
          <ArrowUpRight size={14} aria-hidden />
        </button>
      ) : null}
    </article>
  )
}

AlertCard.propTypes = {
  action: PropTypes.shape({
    id: PropTypes.string,
    title: PropTypes.string,
    detail: PropTypes.string,
    tone: PropTypes.string,
    cta: PropTypes.shape({
      label: PropTypes.string,
      action: PropTypes.string
    })
  }).isRequired,
  featured: PropTypes.bool,
  onCta: PropTypes.func
}

/**
 * Faixa de alertas do Cockpit — top 3 ações de `buildNextActions`
 * como bento cards (1 full-width + até 2 lado a lado).
 */
function StatsNextActions({ stats }) {
  const navigate = useNavigate()
  const actions = useMemo(() => buildNextActions(stats, { topN: 3 }), [stats])

  if (!actions || actions.length === 0) return null

  const [primary, ...secondary] = actions
  const onCta = (cta) => handleCtaNavigate(navigate, cta)

  return (
    <section className="cockpit-alert-strip" aria-label="Próximas ações prioritárias">
      <AlertCard action={primary} featured onCta={onCta} />
      {secondary.length > 0 ? (
        <div
          className={[
            'cockpit-alert-strip__secondary',
            secondary.length === 1 ? 'cockpit-alert-strip__secondary--single' : null
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {secondary.map((action) => (
            <AlertCard key={action.id} action={action} onCta={onCta} />
          ))}
        </div>
      ) : null}
    </section>
  )
}

StatsNextActions.propTypes = {
  stats: PropTypes.object
}

export default StatsNextActions
