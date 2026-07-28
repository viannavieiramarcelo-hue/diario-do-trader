import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'

import { TradeDetailSidebar } from './TradeDetailSidebar'
import TradeDetailHeader from './TradeDetailHeader'
import TradeDetailBody from './TradeDetailBody'
import TradeDetailSkeleton from './TradeDetailSkeleton'
import { Trash2 } from 'lucide-react'

import {
  toSafeNumber,
  calculateRMultiple,
  calculateEfficiencyIndex,
  formatDateTime,
  MS_IN_MINUTE,
  MINUTES_IN_HOUR
} from '../utils'
import { useTradeMetrics } from '../hooks/useTradeMetrics'
import { useTradeMedia } from '../hooks/useTradeMedia'

import './TradeDetailModal.css'
import './MarkdownContent.css'

function TradeDetailModal({ isOpen, onClose, trade, onEdit, onDelete, isLoading }) {
  const [view, setView] = useState('registro')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const {
    mediaList,
    mediaIndex,
    setMediaIndex,
    isLoading: isMediaLoading,
    reloadMedia
  } = useTradeMedia(trade, { enabled: isOpen && !!trade })

  // Sempre abre na visão de registro ao trocar de trade.
  useEffect(() => {
    if (!isOpen) return
    setView('registro')
  }, [isOpen, trade?.id])

  // Navegação por teclado (Setas + Esc)
  useEffect(() => {
    if (!isOpen) return

    const handleKeyPress = (e) => {
      if (mediaList.length > 1) {
        if (e.key === 'ArrowRight') {
          setMediaIndex((prev) => (prev + 1) % mediaList.length)
        }
        if (e.key === 'ArrowLeft') {
          setMediaIndex((prev) => (prev - 1 + mediaList.length) % mediaList.length)
        }
      }
      if (e.key === 'Escape') {
        if (showDeleteConfirm) {
          setShowDeleteConfirm(false)
        } else {
          onClose()
        }
        return
      }
      if ((e.key === 'e' || e.key === 'E') && trade && !showDeleteConfirm) {
        const tag = e.target?.tagName
        if (
          tag !== 'INPUT' &&
          tag !== 'TEXTAREA' &&
          tag !== 'SELECT' &&
          !e.target?.isContentEditable
        ) {
          e.preventDefault()
          onEdit(trade)
        }
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [isOpen, mediaList, onClose, trade, onEdit, showDeleteConfirm])

  // Usa hook com caching para métricas básicas
  const baseMetrics = useTradeMetrics(trade)

  const metrics = useMemo(() => {
    if (!trade) return { liquido: 0, isProfit: false, pontos: 0, bruto: 0, duration: 'N/A' }

    // Calcular Duração
    let duration = 'N/A'
    if (trade.datetime_saida && trade.datetime_entrada) {
      const start = new Date(trade.datetime_entrada)
      const end = new Date(trade.datetime_saida)
      const diffMs = end - start
      const diffMins = Math.floor(diffMs / MS_IN_MINUTE)
      if (diffMins < MINUTES_IN_HOUR) {
        duration = `${diffMins}m`
      } else {
        const hours = Math.floor(diffMins / MINUTES_IN_HOUR)
        const mins = diffMins % MINUTES_IN_HOUR
        duration = `${hours}h ${mins}m`
      }
    }

    // Calcular Risco:Retorno
    let riskReward = 'N/A'
    if (trade.preco_entrada && trade.preco_stop && trade.preco_alvo) {
      const entry = Number(trade.preco_entrada)
      const stop = Number(trade.preco_stop)
      const target = Number(trade.preco_alvo)

      const risk = Math.abs(entry - stop)
      const reward = Math.abs(target - entry)

      if (risk > 0) {
        const ratio = reward / risk
        riskReward = `1:${ratio.toFixed(1)}`
      }
    }

    const rMultiple = calculateRMultiple(trade)
    const efficiency = calculateEfficiencyIndex(trade)

    return {
      ...baseMetrics,
      custosOp: toSafeNumber(trade.custo_operacional),
      irrf: toSafeNumber(trade.irrf_descontado),
      duration,
      riskReward,
      rMultiple: rMultiple.isValid ? rMultiple.value : null,
      efficiency: efficiency.isValid ? efficiency.value : null
    }
  }, [trade, baseMetrics])

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true)
  }

  const confirmDelete = () => {
    setShowDeleteConfirm(false)
    onDelete(trade.id)
  }

  const cancelDelete = () => {
    setShowDeleteConfirm(false)
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="detail-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className={`detail-card${showDeleteConfirm ? ' detail-card--delete-confirm' : ''}`}
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.98, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {isLoading ? (
              <TradeDetailSkeleton />
            ) : trade ? (
              showDeleteConfirm ? (
                <div
                  className="trade-delete-stage"
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="trade-delete-title"
                  aria-describedby="trade-delete-desc"
                  onClick={cancelDelete}
                >
                  <div className="trade-delete-dialog" onClick={(e) => e.stopPropagation()}>
                    <div className="trade-delete-dialog__accent" aria-hidden="true" />

                    <div className="trade-delete-dialog__hero">
                      <div className="trade-delete-dialog__icon-ring">
                        <Trash2 size={26} strokeWidth={1.75} aria-hidden="true" />
                      </div>
                      <h3 id="trade-delete-title" className="trade-delete-dialog__title">
                        Excluir este registro?
                      </h3>
                      <p className="trade-delete-dialog__context">
                        <span className="trade-delete-dialog__asset">{trade.ativo || 'Trade'}</span>
                        {trade.datetime_entrada ? (
                          <span className="trade-delete-dialog__date">
                            {formatDateTime(trade.datetime_entrada)}
                          </span>
                        ) : null}
                      </p>
                    </div>

                    <div className="trade-delete-dialog__body">
                      <p id="trade-delete-desc" className="trade-delete-dialog__warning">
                        O trade será removido do diário, da performance e dos cálculos fiscais.
                        <strong> Esta ação não pode ser desfeita.</strong>
                      </p>
                    </div>

                    <div className="trade-delete-dialog__actions">
                      <button
                        type="button"
                        className="trade-delete-dialog__btn-cancel"
                        onClick={cancelDelete}
                        autoFocus
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="trade-delete-dialog__btn-delete"
                        onClick={confirmDelete}
                      >
                        Excluir registro
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <TradeDetailSidebar
                    mediaList={mediaList}
                    mediaIndex={mediaIndex}
                    setMediaIndex={setMediaIndex}
                    trade={trade}
                    onMediaRefresh={reloadMedia}
                    onEdit={onEdit}
                    isMediaLoading={isMediaLoading}
                  />

                  <div className="detail-journal">
                    <TradeDetailHeader
                      trade={trade}
                      onEdit={onEdit}
                      onDeleteClick={handleDeleteClick}
                      onClose={onClose}
                    />

                    <TradeDetailBody
                      view={view}
                      trade={trade}
                      metrics={metrics}
                      onEdit={onEdit}
                      onBack={() => setView('registro')}
                    />
                  </div>
                </>
              )
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

TradeDetailModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  trade: (props, propName, componentName) => {
    if (props.isOpen && !props[propName]) {
      return new Error(`${componentName}: 'trade' is required when 'isOpen' is true.`)
    }
    if (props[propName] && typeof props[propName] !== 'object') {
      return new Error(`${componentName}: 'trade' must be an object.`)
    }
    return null
  },
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  isLoading: PropTypes.bool
}

export default TradeDetailModal
