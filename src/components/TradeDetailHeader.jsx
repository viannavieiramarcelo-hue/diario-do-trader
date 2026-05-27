import PropTypes from 'prop-types'
import { Calendar, Clock, Pencil, Trash2, X } from 'lucide-react'
import { getTimeFromDate, getDateFromDate } from '../utils'

function buildHeadline(trade) {
  const parts = []
  if (trade.ativo) parts.push(trade.ativo)
  const time = getTimeFromDate(trade.datetime_entrada)
  if (time) parts.push(`${time}h`)
  return parts.length > 0 ? parts.join(' · ') : 'Trade'
}

function isNarrativeFieldEmpty(value) {
  return !value || !String(value).trim()
}

function narrativeIncomplete(trade) {
  return (
    isNarrativeFieldEmpty(trade.contexto) &&
    isNarrativeFieldEmpty(trade.execucao) &&
    isNarrativeFieldEmpty(trade.aprendizado)
  )
}

export default function TradeDetailHeader({
  trade,
  onEdit,
  onDeleteClick,
  onClose,
  activeTab,
  setActiveTab
}) {
  const headline = buildHeadline(trade)
  const showNarrativeDot = narrativeIncomplete(trade)

  return (
    <div className="journal-header">
      <div className="journal-header__main flex-col">
        <h2 id="trade-detail-title" className="journal-title">
          {headline}
        </h2>

        <div
          className="header-tab-selector"
          role="tablist"
          aria-label="Conteúdo do trade"
        >
          <button
            type="button"
            role="tab"
            id="trade-tab-narrativa"
            aria-selected={activeTab === 'narrativa'}
            aria-controls="trade-panel-narrativa"
            className={`header-tab-btn ${activeTab === 'narrativa' ? 'active' : ''}`}
            onClick={() => setActiveTab('narrativa')}
          >
            Narrativa
            {showNarrativeDot ? (
              <span className="header-tab-dot" aria-label="Narrativa incompleta" />
            ) : null}
          </button>
          <button
            type="button"
            role="tab"
            id="trade-tab-metricas"
            aria-selected={activeTab === 'metricas'}
            aria-controls="trade-panel-metricas"
            className={`header-tab-btn ${activeTab === 'metricas' ? 'active' : ''}`}
            onClick={() => setActiveTab('metricas')}
          >
            Métricas
          </button>
        </div>
      </div>

      <div className="header-right-side">
        <div className="journal-actions">
          <button
            type="button"
            className="action-icon-btn"
            title="Editar trade (E)"
            aria-label="Editar trade"
            onClick={() => onEdit(trade)}
          >
            <Pencil />
          </button>
          <button
            type="button"
            className="action-icon-btn delete"
            title="Excluir"
            aria-label="Excluir trade"
            onClick={onDeleteClick}
          >
            <Trash2 />
          </button>
          <button
            type="button"
            className="action-icon-btn"
            title="Fechar"
            aria-label="Fechar"
            onClick={onClose}
          >
            <X />
          </button>
        </div>

        <div className="journal-meta">
          <span className="journal-meta__item">
            <Calendar aria-hidden /> {getDateFromDate(trade.datetime_entrada)}
          </span>
          <span className="journal-meta__item">
            <Clock aria-hidden /> {getTimeFromDate(trade.datetime_entrada)}
          </span>
        </div>
      </div>
    </div>
  )
}

TradeDetailHeader.propTypes = {
  trade: PropTypes.object.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDeleteClick: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  activeTab: PropTypes.string.isRequired,
  setActiveTab: PropTypes.func.isRequired
}
