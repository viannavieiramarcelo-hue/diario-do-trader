import PropTypes from 'prop-types'
import MediaCarousel from './MediaCarousel'
import TradeDetailImageBadges from './TradeDetailImageBadges'

export function TradeDetailSidebar({
  mediaList,
  mediaIndex,
  setMediaIndex,
  trade,
  onEdit,
  onMediaRefresh
}) {
  return (
    <div className="detail-hero">
      <MediaCarousel
        mediaList={mediaList}
        mediaIndex={mediaIndex}
        onMediaIndexChange={setMediaIndex}
        tradeId={trade?.id}
        onMediaRefresh={onMediaRefresh}
      />

      <TradeDetailImageBadges trade={trade} onEdit={onEdit} />
    </div>
  )
}

TradeDetailSidebar.propTypes = {
  mediaList: PropTypes.array.isRequired,
  mediaIndex: PropTypes.number.isRequired,
  setMediaIndex: PropTypes.func.isRequired,
  trade: PropTypes.object,
  onEdit: PropTypes.func.isRequired,
  onMediaRefresh: PropTypes.func
}
