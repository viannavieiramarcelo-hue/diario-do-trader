import './Skeleton.css'
import './TradeDetailModal.css' // Reuse modal layout styles

function TradeDetailSkeleton() {
  return (
    <div className="skeleton-card-inner" style={{ display: 'flex', width: '100%', height: '100%' }}>
      {/* Coluna Esquerda: Mídia */}
      <div className="detail-hero" style={{ background: 'var(--cor-fundo-card)' }}>
        <div className="skeleton" style={{ width: '100%', height: '100%' }} />
        <div className="detail-chips">
          <div className="detail-chips__corner detail-chips__corner--top">
            <div className="detail-chips__group">
              <div
                className="skeleton"
                style={{ width: '48px', height: '22px', borderRadius: '6px' }}
              />
              <div
                className="skeleton"
                style={{ width: '72px', height: '22px', borderRadius: '6px' }}
              />
            </div>
          </div>
          <div className="detail-chips__corner detail-chips__corner--bottom">
            <div className="detail-chips__group">
              <div
                className="skeleton"
                style={{ width: '56px', height: '22px', borderRadius: '6px' }}
              />
              <div
                className="skeleton"
                style={{ width: '100px', height: '22px', borderRadius: '6px' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Coluna Direita: Conteúdo */}
      <div className="detail-journal">
        {/* Header */}
        <div className="detail-header">
          <div className="skeleton skeleton-text" style={{ width: '200px', height: '24px' }}></div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div
              className="skeleton"
              style={{ width: '32px', height: '32px', borderRadius: '4px' }}
            ></div>
            <div
              className="skeleton"
              style={{ width: '32px', height: '32px', borderRadius: '4px' }}
            ></div>
          </div>
        </div>

        {/* Tabs */}
        <div className="detail-tabs">
          <div
            className="skeleton"
            style={{ width: '100px', height: '30px', marginRight: '16px' }}
          ></div>
          <div className="skeleton" style={{ width: '100px', height: '30px' }}></div>
        </div>

        {/* Metrics Grid */}
        <div className="detail-metrics-grid" style={{ marginTop: '24px' }}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="detail-metric-card">
              <div
                className="skeleton skeleton-text"
                style={{ width: '60%', height: '12px' }}
              ></div>
              <div
                className="skeleton skeleton-text"
                style={{ width: '80%', height: '20px', marginTop: '8px' }}
              ></div>
            </div>
          ))}
        </div>

        {/* Narrative Content */}
        <div style={{ marginTop: '24px', padding: '0 24px' }}>
          <div className="skeleton skeleton-text" style={{ width: '100%', height: '16px' }}></div>
          <div className="skeleton skeleton-text" style={{ width: '90%', height: '16px' }}></div>
          <div className="skeleton skeleton-text" style={{ width: '95%', height: '16px' }}></div>
        </div>
      </div>
    </div>
  )
}

export default TradeDetailSkeleton
