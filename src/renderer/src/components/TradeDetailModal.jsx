import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'

import { TradeDetailSidebar } from './TradeDetailSidebar'
import TradeDetailHeader from './TradeDetailHeader'
import TradeDetailBody from './TradeDetailBody'
import TradeDetailSkeleton from './TradeDetailSkeleton'
import * as Icons from './Icons'

import { toSafeNumber, MS_IN_MINUTE, MINUTES_IN_HOUR } from '../utils'
import { useTradeMetrics } from '../hooks/useTradeMetrics'
import { api } from '../services/apiClient'

import './TradeDetailModal.css'
import './MarkdownContent.css'

function TradeDetailModal({ isOpen, onClose, trade, onEdit, onDelete, isLoading }) {
  const [mediaIndex, setMediaIndex] = useState(0)
  const [mediaList, setMediaList] = useState([])
  const [activeTab, setActiveTab] = useState('narrativa')

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  // Função para carregar mídia - useCallback para poder chamar novamente
  const loadMedia = useCallback(async () => {
    if (!trade) {
      setMediaList([])
      return
    }

    const items = []
    const cacheBust = Date.now()

    // Sempre consulta o backend — has_image/has_video podem estar desatualizados após edição
    try {
      const result = await api.getTradeMedia(trade.id, 'image')
      if (result.success && result.data) {
        items.push({
          type: 'image',
          src: result.data,
          key: `image-${trade.id}-${cacheBust}`
        })
      }
    } catch (error) {
      console.error('Erro ao carregar imagem:', error)
    }

    try {
      const result = await api.getTradeMedia(trade.id, 'video')
      if (result.success && result.data) {
        items.push({
          type: 'video',
          src: result.data,
          key: `video-${trade.id}-${cacheBust}`
        })
      }
    } catch (error) {
      console.error('Erro ao carregar vídeo:', error)
    }

    setMediaList(items)
    setMediaIndex(0)
  }, [trade])

  // Load media when modal opens
  useEffect(() => {
    if (!isOpen || !trade) {
      setMediaList([])
      return
    }

    loadMedia()
  }, [isOpen, trade, loadMedia])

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
        onClose()
        return
      }
      if ((e.key === 'e' || e.key === 'E') && trade && !showDeleteConfirm) {
        const tag = e.target?.tagName
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !e.target?.isContentEditable) {
          e.preventDefault()
          onEdit(trade)
        }
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [isOpen, mediaList, onClose, trade, onEdit, showDeleteConfirm])

  // Limpeza de vídeo para evitar memory leaks
  useEffect(() => {
    return () => {
      const videos = document.querySelectorAll('.detail-media-img')
      videos.forEach((v) => {
        if (v.tagName === 'VIDEO') {
          v.pause()
          v.src = ''
          v.load()
        }
      })
    }
  }, [isOpen])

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

    return {
      ...baseMetrics,
      custosOp: toSafeNumber(trade.custo_operacional),
      irrf: toSafeNumber(trade.irrf_descontado),
      duration,
      riskReward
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
            className="detail-card"
            onClick={(e) => e.stopPropagation()}
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            {isLoading ? (
              <TradeDetailSkeleton />
            ) : trade ? (
              <>
                {showDeleteConfirm && (
                  <div className="settings-modal-overlay" onClick={cancelDelete}>
                    <div className="settings-modal danger" onClick={(e) => e.stopPropagation()}>
                      <div className="settings-modal-header">
                        <Icons.Trash className="modal-icon danger" />
                        <h3>Excluir Registro?</h3>
                      </div>
                      <div className="settings-modal-body">
                        <p>Esta ação é permanente e não pode ser desfeita.</p>
                      </div>
                      <div className="settings-modal-actions">
                        <button onClick={cancelDelete} className="btn-modal-cancel">
                          Cancelar
                        </button>
                        <button onClick={confirmDelete} className="btn-modal-confirm danger">
                          Confirmar Exclusão
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* --- COLUNA ESQUERDA: Mídia --- */}
                <TradeDetailSidebar
                  mediaList={mediaList}
                  mediaIndex={mediaIndex}
                  setMediaIndex={setMediaIndex}
                  trade={trade}
                  onEdit={onEdit}
                  onMediaRefresh={loadMedia}
                />

                {/* --- COLUNA DIREITA: Conteúdo --- */}
                <div className="detail-journal">
                  <TradeDetailHeader
                    trade={trade}
                    onEdit={onEdit}
                    onDeleteClick={handleDeleteClick}
                    onClose={onClose}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                  />

                  <TradeDetailBody
                    activeTab={activeTab}
                    trade={trade}
                    metrics={metrics}
                    onEdit={onEdit}
                  />
                </div>
              </>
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
