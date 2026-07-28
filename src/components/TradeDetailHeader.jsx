import PropTypes from 'prop-types'
import { Calendar, Clock, Pencil, Trash2, X } from 'lucide-react'
import { getTimeFromDate, getDateFromDate } from '../utils'
import './TradeDetailHeader.css'

function buildHeadline(trade) {
  return trade.ativo?.trim() || 'Trade'
}

export default function TradeDetailHeader({ trade, onEdit, onDeleteClick, onClose }) {
  const headline = buildHeadline(trade)

  return (
    <header className="detail-head">
      <div className="detail-head__meta-row">
        {trade.datetime_entrada ? (
          <div className="detail-head__meta">
            <span className="detail-head__meta-item">
              <Calendar size={12} aria-hidden />
              {getDateFromDate(trade.datetime_entrada)}
            </span>
            <span className="detail-head__meta-sep" aria-hidden>
              ·
            </span>
            <span className="detail-head__meta-item">
              <Clock size={12} aria-hidden />
              {getTimeFromDate(trade.datetime_entrada)}
            </span>
          </div>
        ) : (
          <span />
        )}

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
          <span className="detail-head__toolbar-sep" aria-hidden />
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

      <div className="detail-head__title-row">
        <h2 id="trade-detail-title" className="detail-head__title">
          {headline}
        </h2>
      </div>
    </header>
  )
}

TradeDetailHeader.propTypes = {
  trade: PropTypes.object.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDeleteClick: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired
}
