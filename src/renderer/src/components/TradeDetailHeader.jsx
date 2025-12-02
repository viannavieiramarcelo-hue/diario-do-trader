import PropTypes from 'prop-types'
import Icons from './Icons'
import { getTimeFromDate, getDateFromDate } from '../utils'

export default function TradeDetailHeader({ trade, onEdit, onDeleteClick, onClose }) {
    return (
        <div className="journal-header">
            <div className="flex-col">
                <h2 className="journal-title">{trade.setup || 'Setup não definido'}</h2>
                <div className="journal-meta">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>{trade.ativo}</span>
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
                    onClick={onDeleteClick}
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
    )
}

TradeDetailHeader.propTypes = {
    trade: PropTypes.object.isRequired,
    onEdit: PropTypes.func.isRequired,
    onDeleteClick: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired
}
