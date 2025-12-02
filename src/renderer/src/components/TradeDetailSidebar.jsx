import PropTypes from 'prop-types'
import MediaCarousel from './MediaCarousel'
import Icons from './Icons'

export default function TradeDetailSidebar({
    mediaList,
    mediaIndex,
    setMediaIndex,
    activeTab,
    setActiveTab
}) {
    return (
        <div className="detail-hero">
            <MediaCarousel
                mediaList={mediaList}
                mediaIndex={mediaIndex}
                onMediaIndexChange={setMediaIndex}
            />

            {/* Segmented Control - Canto Superior Direito */}
            <div className="detail-hero-tabs">
                <div className="segment-track">
                    <div
                        className="segment-slider"
                        style={{
                            transform: activeTab === 'narrativa' ? 'translateX(0)' : 'translateX(100%)'
                        }}
                    />
                    <button
                        className={`segment-btn ${activeTab === 'narrativa' ? 'active' : ''}`}
                        onClick={() => setActiveTab('narrativa')}
                        aria-label="Ver narrativa do trade"
                    >
                        <Icons.FileText size={14} />
                        Narrativa
                    </button>
                    <button
                        className={`segment-btn ${activeTab === 'metricas' ? 'active' : ''}`}
                        onClick={() => setActiveTab('metricas')}
                        aria-label="Ver métricas do trade"
                    >
                        <Icons.BarChart size={14} />
                        Métricas
                    </button>
                </div>
            </div>
        </div>
    )
}

TradeDetailSidebar.propTypes = {
    mediaList: PropTypes.array.isRequired,
    mediaIndex: PropTypes.number.isRequired,
    setMediaIndex: PropTypes.func.isRequired,
    activeTab: PropTypes.string.isRequired,
    setActiveTab: PropTypes.func.isRequired
}
