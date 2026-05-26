import './Skeleton.css'

function TradeCardSkeleton() {
  return (
    <div className="trade-card-skeleton">
      {/* Header: Date and ID */}
      <div className="skeleton-header">
        <div className="skeleton skeleton-text" style={{ width: '100px', height: '14px' }}></div>
        <div className="skeleton skeleton-text" style={{ width: '40px', height: '14px' }}></div>
      </div>

      {/* Info Grid */}
      <div className="skeleton-grid">
        <div className="skeleton skeleton-block" style={{ height: '40px' }}></div>
        <div className="skeleton skeleton-block" style={{ height: '40px' }}></div>
        <div className="skeleton skeleton-block" style={{ height: '40px' }}></div>
      </div>

      {/* Footer: Status */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
        <div
          className="skeleton skeleton-text"
          style={{ width: '80px', height: '20px', borderRadius: '12px' }}
        ></div>
      </div>
    </div>
  )
}

export default TradeCardSkeleton
