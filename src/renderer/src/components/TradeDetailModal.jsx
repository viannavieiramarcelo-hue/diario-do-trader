import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import PropTypes from 'prop-types'

import {
  toSafeNumber,
  useTradeMetrics,
  getTimeFromDate,
  getDateFromDate,
  MS_IN_MINUTE,
  MINUTES_IN_HOUR
} from '../utils'
import MediaCarousel from './MediaCarousel'
import TradeMetricsTab from './TradeMetricsTab'
import TradeNarrativeTab from './TradeNarrativeTab'
import './TradeDetailModal.css'
import './MarkdownContent.css'

// Ícones SVG inline (Zero dependências)
import Icons from './Icons'

const getMediaUrl = (path) => {
  if (!path) return null
  if (path.startsWith('data:')) return path
  return `local-media://${path.replace(/\\/g, '/')}`
}

function TradeDetailModal({ isOpen, onClose, trade, onEdit, onDelete }) {
  const [mediaIndex, setMediaIndex] = useState(0)
  const [mediaList, setMediaList] = useState([])
  const [activeTab, setActiveTab] = useState('narrativa')

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  useEffect(() => {
    if (!isOpen || !trade) {
      setMediaList([])
      return
    }
    const items = []
    const imgSrc = getMediaUrl(trade.path_imagem)
    if (imgSrc) items.push({ type: 'image', src: imgSrc })
    const vidSrc = getMediaUrl(trade.path_video)
    if (vidSrc) items.push({ type: 'video', src: vidSrc })
    setMediaList(items)
    setMediaIndex(0)
  }, [isOpen, trade])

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
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [isOpen, mediaList, onClose])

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

  // if (!isOpen || !trade) return null // Removido para usar AnimatePresence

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
      {isOpen && trade && (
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
            {showDeleteConfirm && (
              <div className="confirm-modal-overlay">
                <div className="confirm-modal-content">
                  <div className="confirm-modal-icon">
                    <Icons.Trash />
                  </div>
                  <h3 className="confirm-modal-title">Excluir Registro?</h3>
                  <p className="confirm-modal-description">
                    Esta ação é permanente e não pode ser desfeita.
                  </p>
                  <div className="confirm-modal-actions">
                    <button onClick={cancelDelete} className="confirm-modal-cancel">
                      Cancelar
                    </button>
                    <button onClick={confirmDelete} className="confirm-modal-confirm">
                      Confirmar Exclusão
                    </button>
                  </div>
                </div>
              </div>
            )}
            {/* --- COLUNA ESQUERDA: Mídia --- */}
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

            {/* --- COLUNA DIREITA: ConteÃºdo --- */}
            <div className="detail-journal">
              {/* CabeÃ§alho Fixo */}
              <div className="journal-header">
                <div className="flex-col">
                  <h2 className="journal-title">{trade.setup || 'Setup nÃ£o definido'}</h2>
                  <div className="journal-meta">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {trade.ativo}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {trade.tipo_ativo || '-'}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {trade.tipo_operacao || '-'}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {trade.tempo_grafico || '-'}
                    </span>
                    <span style={{ color: '#52525b', userSelect: 'none' }}>|</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Icons.Calendar /> {getDateFromDate(trade.datetime_entrada)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Icons.Clock /> {getTimeFromDate(trade.datetime_entrada)}
                    </span>
                  </div>
                </div>

                <div className="journal-actions">
                  <button
                    className="action-icon-btn"
                    title="Editar"
                    aria-label="Editar trade"
                    onClick={() => onEdit(trade)}
                  >
                    <Icons.Edit />
                  </button>
                  <button
                    className="action-icon-btn delete"
                    title="Excluir"
                    aria-label="Excluir trade"
                    onClick={handleDeleteClick}
                  >
                    <Icons.Trash />
                  </button>
                  <button
                    className="action-icon-btn"
                    title="Fechar"
                    aria-label="Fechar"
                    onClick={onClose}
                  >
                    <Icons.X />
                  </button>
                </div>
              </div>

              {/* --- CONTEÚDO SCROLLABLE --- */}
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
            </div>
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
  onDelete: PropTypes.func.isRequired
}

export default TradeDetailModal
