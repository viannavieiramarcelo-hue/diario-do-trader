import PropTypes from 'prop-types'
import { motion, AnimatePresence } from 'framer-motion'
import TradeNarrativeTab from './TradeNarrativeTab'
import TradeMetricsTab from './TradeMetricsTab'

export default function TradeDetailBody({ activeTab, trade, metrics }) {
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
                        <TradeNarrativeTab trade={trade} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="metricas"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.2 }}
                    >
                        <TradeMetricsTab trade={trade} metrics={metrics} />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

TradeDetailBody.propTypes = {
    activeTab: PropTypes.string.isRequired,
    trade: PropTypes.object.isRequired,
    metrics: PropTypes.object.isRequired
}
