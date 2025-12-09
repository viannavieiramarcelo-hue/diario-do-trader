import TradeDetailSkeleton from './TradeDetailSkeleton'
import './TradeDetailModal.css'

function TradeDetailLoader() {
    return (
        <div className="detail-overlay" style={{ opacity: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="detail-card" style={{ opacity: 1, transform: 'none', position: 'relative' }}>
                <TradeDetailSkeleton />
            </div>
        </div>
    )
}

export default TradeDetailLoader
