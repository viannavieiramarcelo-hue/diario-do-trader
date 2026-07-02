import { useState } from 'react'
import PropTypes from 'prop-types'
import MediaCarousel from './MediaCarousel'
import TradeDetailImageBadges from './TradeDetailImageBadges'

export function TradeDetailSidebar({
  mediaList,
  mediaIndex,
  setMediaIndex,
  trade,
  onMediaRefresh,
  isMediaLoading = false
}) {
  const [isChartInteracting, setIsChartInteracting] = useState(false)

  return (
    <div className="detail-hero">
      <MediaCarousel
        mediaList={mediaList}
        mediaIndex={mediaIndex}
        onMediaIndexChange={setMediaIndex}
        onMediaRefresh={onMediaRefresh}
        onChartInteractingChange={setIsChartInteracting}
        isLoading={isMediaLoading}
      />

      <TradeDetailImageBadges trade={trade} dimmed={isChartInteracting} />
    </div>
  )
}

TradeDetailSidebar.propTypes = {
  mediaList: PropTypes.array.isRequired,
  mediaIndex: PropTypes.number.isRequired,
  setMediaIndex: PropTypes.func.isRequired,
  trade: PropTypes.object,
  onMediaRefresh: PropTypes.func,
  isMediaLoading: PropTypes.bool
}
