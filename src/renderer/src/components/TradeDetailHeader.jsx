import PropTypes from 'prop-types'
import * as Icons from './Icons'
import { getTimeFromDate, getDateFromDate } from '../utils'

export default function TradeDetailHeader({
  trade,
  onEdit,
  onDeleteClick,
  onClose,
  activeTab,
  setActiveTab
}) {
  return (
    <div className="journal-header">
      <div className="flex-col">
        <h2 className="journal-title">
          {trade.setup || 'Setup não definido'}
          {trade.contexto_mercado && (
            <span
              style={{
                fontSize: '0.6em',
                marginLeft: '10px',
                background: 'rgba(255,255,255,0.1)',
                padding: '2px 8px',
                borderRadius: '4px',
                verticalAlign: 'middle'
              }}
            >
              {trade.contexto_mercado}
            </span>
          )}
        </h2>
        <div className="header-tab-selector">
          <button
            className={`header-tab-btn ${activeTab === 'narrativa' ? 'active' : ''}`}
            onClick={() => setActiveTab('narrativa')}
          >
            Narrativa
          </button>
          <button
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
            onClick={onDeleteClick}
          >
            <Icons.Trash />
          </button>
          <button className="action-icon-btn" title="Fechar" aria-label="Fechar" onClick={onClose}>
            <Icons.X />
          </button>
        </div>

        <div className="journal-meta">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Icons.Calendar /> {getDateFromDate(trade.datetime_entrada)}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Icons.Clock /> {getTimeFromDate(trade.datetime_entrada)}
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
