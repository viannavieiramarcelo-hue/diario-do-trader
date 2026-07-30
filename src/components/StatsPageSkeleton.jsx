import './Skeleton.css'

/**
 * Skeleton alinhado ao grid do Cockpit de Performance (Fase 1).
 * Ordem: alertas → hero (resultado + curva) → triade → timing.
 */
function StatsPageSkeleton() {
  return (
    <div className="cockpit-skeleton" aria-hidden>
      <div className="cockpit-skeleton__alerts">
        <div className="skeleton skeleton-block cockpit-skeleton__alert-full" />
        <div className="cockpit-skeleton__alerts-row">
          <div className="skeleton skeleton-block cockpit-skeleton__alert-half" />
          <div className="skeleton skeleton-block cockpit-skeleton__alert-half" />
        </div>
      </div>

      <div className="cockpit-skeleton__hero">
        <div className="stats-card-skeleton cockpit-skeleton__result">
          <div className="skeleton skeleton-text" style={{ width: '45%', height: '14px' }} />
          <div
            className="skeleton skeleton-block"
            style={{ width: '70%', height: '36px', marginTop: '12px' }}
          />
          <div
            className="skeleton skeleton-text"
            style={{ width: '55%', height: '12px', marginTop: 'auto' }}
          />
        </div>
        <div className="chart-skeleton cockpit-skeleton__curve" />
      </div>

      <div className="cockpit-skeleton__triad">
        {[1, 2, 3].map((i) => (
          <div key={i} className="stats-card-skeleton">
            <div className="skeleton skeleton-text" style={{ width: '50%', height: '14px' }} />
            <div
              className="skeleton skeleton-block"
              style={{ width: '100%', height: '72px', marginTop: '16px' }}
            />
          </div>
        ))}
      </div>

      <div className="chart-skeleton cockpit-skeleton__timing" />
    </div>
  )
}

export default StatsPageSkeleton
