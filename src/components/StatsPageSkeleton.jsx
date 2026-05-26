import './Skeleton.css'

function StatsPageSkeleton() {
  return (
    <div className="stats-page-container">
      <header className="app-header">
        <div className="skeleton skeleton-text" style={{ width: '200px', height: '32px' }}></div>
        <div className="skeleton skeleton-text" style={{ width: '150px', height: '32px' }}></div>
      </header>

      {/* Top Grid */}
      <div className="stats-skeleton-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="stats-card-skeleton">
            <div className="skeleton skeleton-text" style={{ width: '60%', height: '16px' }}></div>
            <div
              className="skeleton skeleton-block"
              style={{ width: '80%', height: '40px', alignSelf: 'center' }}
            ></div>
            <div className="skeleton skeleton-text" style={{ width: '40%', height: '12px' }}></div>
          </div>
        ))}
      </div>

      {/* Split View */}
      <div className="stats-split-skeleton">
        {/* Chart Area */}
        <div className="chart-skeleton"></div>

        {/* Diagnostic Panel */}
        <div className="panel-skeleton">
          <div
            className="skeleton skeleton-text"
            style={{ width: '100%', height: '24px', marginBottom: '16px' }}
          ></div>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div
                className="skeleton skeleton-text"
                style={{ width: '40%', height: '14px' }}
              ></div>
              <div
                className="skeleton skeleton-text"
                style={{ width: '30%', height: '14px' }}
              ></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default StatsPageSkeleton
