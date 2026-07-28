import './Skeleton.css'

/** Placeholder alinhado ao card de tape do Diário. */
function TradeCardSkeleton() {
  return (
    <div className="trade-card-skeleton">
      <div className="skeleton skeleton-text" style={{ width: '48px', height: '10px' }} />
      <div className="skeleton skeleton-text" style={{ width: '70%', height: '14px' }} />
      <div style={{ marginTop: '4px' }}>
        <div className="skeleton skeleton-text" style={{ width: '85%', height: '16px' }} />
        <div className="skeleton skeleton-text" style={{ width: '45%', height: '11px' }} />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: '8px',
          paddingTop: '10px',
          borderTop: '1px solid var(--cor-borda)'
        }}
      >
        <div className="skeleton skeleton-text" style={{ width: '96px', height: '18px' }} />
        <div className="skeleton skeleton-text" style={{ width: '64px', height: '12px' }} />
      </div>
    </div>
  )
}

export default TradeCardSkeleton
