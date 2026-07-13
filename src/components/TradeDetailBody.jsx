import PropTypes from 'prop-types'
import { motion, AnimatePresence } from 'framer-motion'
import TradeNarrativeTab from './TradeNarrativeTab'
import TradeMetricsTab from './TradeMetricsTab'
import TradeAtlasTab from './TradeAtlasTab'

export default function TradeDetailBody({ activeTab, trade, metrics, onEdit }) {
  return (
    <div className="scroll-container custom-scrollbar">
      <AnimatePresence mode="wait">
        {activeTab === 'narrativa' ? (
          <motion.div
            key="narrativa"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
          >
            <TradeNarrativeTab trade={trade} onEdit={onEdit} />
          </motion.div>
        ) : activeTab === 'atlas' ? (
          <motion.div
            key="atlas"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <TradeAtlasTab trade={trade} metrics={metrics} />
          </motion.div>
        ) : (
          <motion.div
            key="metricas"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <TradeMetricsTab trade={trade} metrics={metrics} onEdit={onEdit} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

TradeDetailBody.propTypes = {
  activeTab: PropTypes.string.isRequired,
  trade: PropTypes.object.isRequired,
  metrics: PropTypes.object.isRequired,
  onEdit: PropTypes.func.isRequired
}
