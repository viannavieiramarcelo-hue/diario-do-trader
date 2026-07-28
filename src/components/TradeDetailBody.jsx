import PropTypes from 'prop-types'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import TradeNarrativeTab from './TradeNarrativeTab'
import AtlasTradeReviewPanel from './AtlasTradeReviewPanel'
import './TradeAtlasTab.css'

/**
 * Corpo da coluna direita: visão "registro" (narrativa + métricas) ou revisão
 * ATLAS. O CTA de entrada para o ATLAS foi removido temporariamente da UI;
 * a view 'atlas' e o painel permanecem prontos para reentrada.
 */
export default function TradeDetailBody({ view, trade, metrics, onEdit, onBack }) {
  return (
    <div className="scroll-container custom-scrollbar">
      <AnimatePresence mode="wait">
        {view === 'atlas' ? (
          <motion.div
            key="atlas"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            <div className="atlas-tab-view">
              <button type="button" className="atlas-back" onClick={onBack}>
                <ArrowLeft size={13} aria-hidden />
                Voltar ao registro
              </button>
              <AtlasTradeReviewPanel trade={trade} metrics={metrics} />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="registro"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
          >
            <TradeNarrativeTab trade={trade} metrics={metrics} onEdit={onEdit} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

TradeDetailBody.propTypes = {
  view: PropTypes.oneOf(['registro', 'atlas']).isRequired,
  trade: PropTypes.object.isRequired,
  metrics: PropTypes.object.isRequired,
  onEdit: PropTypes.func.isRequired,
  onBack: PropTypes.func
}
