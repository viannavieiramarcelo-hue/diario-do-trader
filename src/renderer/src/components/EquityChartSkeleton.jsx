import './Skeleton.css'

function EquityChartSkeleton() {
  return (
    <div
      className="chart-skeleton"
      style={{
        width: '100%',
        height: '100%',
        minHeight: '300px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        gap: '8px'
      }}
    >
      {/* Simulate grid lines or simplified chart bars */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          height: '100%',
          gap: '4px',
          opacity: 0.5
        }}
      >
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="skeleton"
            style={{
              flex: 1,
              height: `${Math.random() * 60 + 20}%`,
              borderRadius: '2px 2px 0 0'
            }}
          ></div>
        ))}
      </div>
    </div>
  )
}

export default EquityChartSkeleton
