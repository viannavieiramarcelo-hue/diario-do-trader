import PropTypes from 'prop-types'
import AtlasTradeReviewPanel from './AtlasTradeReviewPanel'
import './TradeAtlasTab.css'

export default function TradeAtlasTab({ trade, metrics }) {
  return (
    <div
      id="trade-panel-atlas"
      role="tabpanel"
      aria-labelledby="trade-tab-atlas"
      className="atlas-tab-view"
    >
      <AtlasTradeReviewPanel trade={trade} metrics={metrics} />
    </div>
  )
}

TradeAtlasTab.propTypes = {
  trade: PropTypes.object.isRequired,
  metrics: PropTypes.object
}
