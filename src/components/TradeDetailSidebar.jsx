import PropTypes from 'prop-types'
import MediaCarousel from './MediaCarousel'

export function TradeDetailSidebar({
  mediaList,
  mediaIndex,
  setMediaIndex,
  trade,
  onMediaRefresh,
  onEdit,
  isMediaLoading = false
}) {
  const handleAttach = () => {
    if (typeof onEdit === 'function' && trade) onEdit(trade)
  }

  return (
    <div className="detail-hero">
      <MediaCarousel
        mediaList={mediaList}
        mediaIndex={mediaIndex}
        onMediaIndexChange={setMediaIndex}
        onMediaRefresh={onMediaRefresh}
        onAttach={typeof onEdit === 'function' ? handleAttach : undefined}
        isLoading={isMediaLoading}
      />
    </div>
  )
}

TradeDetailSidebar.propTypes = {
  mediaList: PropTypes.array.isRequired,
  mediaIndex: PropTypes.number.isRequired,
  setMediaIndex: PropTypes.func.isRequired,
  trade: PropTypes.object,
  onMediaRefresh: PropTypes.func,
  onEdit: PropTypes.func,
  isMediaLoading: PropTypes.bool
}
