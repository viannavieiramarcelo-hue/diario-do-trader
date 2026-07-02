export default function TaxesSkeleton() {
  return (
    <>
      <div className="taxes-skeleton">
        <div className="taxes-skeleton__panel taxes-skeleton__panel--tall">
          <div className="taxes-skeleton__line taxes-skeleton__line--title" />
          <div className="taxes-skeleton__line taxes-skeleton__line--sub" />
          <div className="taxes-skeleton__line taxes-skeleton__line--value" />
          <div className="taxes-skeleton__line taxes-skeleton__line--sub" />
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="taxes-skeleton__panel">
            <div className="taxes-skeleton__line taxes-skeleton__line--title" />
            <div className="taxes-skeleton__line taxes-skeleton__line--value" />
            <div className="taxes-skeleton__line taxes-skeleton__line--sub" />
          </div>
        ))}
      </div>
      <div className="taxes-skeleton__table">
        <div className="taxes-skeleton__line taxes-skeleton__line--title" />
        <div className="taxes-skeleton__line taxes-skeleton__line--sub" />
      </div>
    </>
  )
}
