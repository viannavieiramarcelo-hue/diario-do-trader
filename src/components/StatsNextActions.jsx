import { useMemo } from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { Compass, ArrowUpRight } from 'lucide-react'
import { buildNextActions } from '../utils/math/index'
import './StatsNextActions.css'

/**
 * Painel "Próximas Ações" — fecha a Página de Performance com até 3 ações
 * concretas, derivadas dos stats. Cada ação tem CTA navegável.
 *
 * O componente é silencioso quando não há ações suficientes (página sem dados
 * ou trader com tudo equilibrado).
 */
function StatsNextActions({ stats }) {
  const navigate = useNavigate()

  const actions = useMemo(() => buildNextActions(stats, { topN: 3 }), [stats])

  if (!actions || actions.length === 0) return null

  const handleCta = (action) => {
    if (!action) return
    if (action.action.startsWith('go-diary-direction-')) {
      const direction = action.action.endsWith('long') ? 'long' : 'short'
      navigate('/', { state: { filterDirection: direction, fromStatsPage: true } })
    } else if (action.action.startsWith('go-diary-setup:')) {
      const setupName = action.action.slice('go-diary-setup:'.length)
      navigate('/', { state: { filterSetup: setupName, fromStatsPage: true } })
    } else if (action.action === 'go-diary-uncategorized') {
      navigate('/', { state: { focusOnIncomplete: true, fromStatsPage: true } })
    }
  }

  return (
    <section
      className="bento-card stats-next-actions"
      aria-labelledby="stats-next-actions-heading"
    >
      <div className="stats-next-actions__header">
        <div className="stats-next-actions__title-row">
          <Compass size={18} className="stats-next-actions__icon" aria-hidden />
          <h2 id="stats-next-actions-heading" className="stats-next-actions__title">
            Próximas ações da semana
          </h2>
          <span className="stats-next-actions__count">{actions.length} de 3</span>
        </div>
        <p className="stats-next-actions__lead">
          Top movimentos priorizados pelo impacto. Derivados automaticamente do recorte atual — use
          como pauta da sua revisão semanal.
        </p>
      </div>

      <ol className="stats-next-actions__list">
        {actions.map((a, idx) => (
          <li
            key={a.id}
            className={`stats-next-actions__item stats-next-actions__item--${a.tone || 'neutral'}`}
          >
            <span className="stats-next-actions__rank">{idx + 1}</span>
            <div className="stats-next-actions__body">
              <h3 className="stats-next-actions__action-title">{a.title}</h3>
              <p className="stats-next-actions__action-detail">{a.detail}</p>
            </div>
            {a.cta && (
              <button
                type="button"
                className="stats-next-actions__cta"
                onClick={() => handleCta(a.cta)}
                aria-label={a.cta.label}
              >
                {a.cta.label}
                <ArrowUpRight size={14} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

StatsNextActions.propTypes = {
  stats: PropTypes.object
}

export default StatsNextActions
