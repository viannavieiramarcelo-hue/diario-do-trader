import PropTypes from 'prop-types'
import { Calendar, Clock, Pencil, Sparkles, Trash2, X } from 'lucide-react'
import { OP_BUY, getTimeFromDate, getDateFromDate } from '../utils'
import './TradeDetailHeader.css'

function buildHeadline(trade) {
  return trade.ativo?.trim() || 'Trade'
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
  const isLong = trade.tipo_operacao === OP_BUY

  return (
    <header className="detail-head">
      <div className="detail-head__top">
        <div className="detail-head__lead">
          <div className="detail-head__title-row">
            <h2 id="trade-detail-title" className="detail-head__title">
              {headline}
            </h2>
            <div className="detail-head__chips">
              {trade.tipo_operacao ? (
                <span
                  className={`detail-head__chip ${isLong ? 'detail-head__chip--long' : 'detail-head__chip--short'}`}
                >
                  {trade.tipo_operacao}
                </span>
              ) : null}
              {trade.tempo_grafico ? (
                <span className="detail-head__chip detail-head__chip--neutral">{trade.tempo_grafico}</span>
              ) : null}
              {trade.setup ? (
                <span className="detail-head__chip detail-head__chip--neutral">{trade.setup}</span>
              ) : null}
            </div>
          </div>

          {trade.datetime_entrada ? (
            <div className="detail-head__meta">
              <span className="detail-head__meta-item">
                <Calendar size={12} aria-hidden />
                {getDateFromDate(trade.datetime_entrada)}
              </span>
              <span className="detail-head__meta-item">
                <Clock size={12} aria-hidden />
                {getTimeFromDate(trade.datetime_entrada)}
              </span>
            </div>
          ) : null}
        </div>

        <div className="detail-head__toolbar">
          <button
            type="button"
            className="action-icon-btn"
            title="Editar trade (E)"
            aria-label="Editar trade"
            onClick={() => onEdit(trade)}
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            className="action-icon-btn delete"
            title="Excluir"
            aria-label="Excluir trade"
            onClick={onDeleteClick}
          >
            <Trash2 size={16} />
          </button>
          <button
            type="button"
            className="action-icon-btn"
            title="Fechar"
            aria-label="Fechar"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="detail-head__tabs" role="tablist" aria-label="Conteúdo do trade">
        <button
          type="button"
          role="tab"
          id="trade-tab-narrativa"
          aria-selected={activeTab === 'narrativa'}
          aria-controls="trade-panel-narrativa"
          className={`detail-head__tab ${activeTab === 'narrativa' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('narrativa')}
        >
          Narrativa
          {showNarrativeDot ? (
            <span className="detail-head__tab-dot" aria-label="Narrativa incompleta" />
          ) : null}
        </button>
        <button
          type="button"
          role="tab"
          id="trade-tab-metricas"
          aria-selected={activeTab === 'metricas'}
          aria-controls="trade-panel-metricas"
          className={`detail-head__tab ${activeTab === 'metricas' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('metricas')}
        >
          Métricas
        </button>
        <button
          type="button"
          role="tab"
          id="trade-tab-atlas"
          aria-selected={activeTab === 'atlas'}
          aria-controls="trade-panel-atlas"
          className={`detail-head__tab detail-head__tab--atlas ${activeTab === 'atlas' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('atlas')}
        >
          <Sparkles size={13} aria-hidden />
          ATLAS
        </button>
      </div>
    </header>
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
