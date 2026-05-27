export default function TaxesSkeleton() {
  return (
    <>
      <div className="taxes-top-cards">
        {[1, 2, 3].map((i) => (
          <div key={i} className="taxes-skeleton-card">
            <div className="taxes-skeleton-title"></div>
            <div className="taxes-skeleton-value"></div>
            <div className="taxes-skeleton-sub"></div>
          </div>
        ))}
      </div>
      <div className="taxes-skeleton-card" style={{ flex: 1 }}>
        <div className="taxes-skeleton-title"></div>
        <div className="taxes-skeleton-value" style={{ width: '100%', height: '200px' }}></div>
      </div>
    </>
  )
}
