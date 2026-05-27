import { useState } from 'react'
import PropTypes from 'prop-types'

import { formatCurrency } from '../../utils/math'
import { formatMonthName } from '../../utils/fiscalUi'

export default function TaxesPaymentModal({ data, onClose, onSubmit }) {
  const [valorPago, setValorPago] = useState(data?.valorEsperado?.toString() || '')
  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().split('T')[0])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(valorPago, dataPagamento)
  }

  return (
    <div className="settings-modal-overlay" onClick={onClose}>
      <div
        className="settings-modal info"
        style={{ width: '400px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings-modal-header">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="modal-icon info"
          >
            <line x1="12" y1="1" x2="12" y2="23" />
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          </svg>
          <h3>Registrar Pagamento</h3>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="settings-modal-body">
            <div
              className="payment-info-summary"
              style={{
                marginBottom: '20px',
                background: 'rgba(255,255,255,0.05)',
                padding: '12px',
                borderRadius: '8px'
              }}
            >
              <div
                style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}
              >
                <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Competência</span>
                <span style={{ color: '#f8fafc', fontWeight: '500' }}>
                  {formatMonthName(data.monthKey)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Valor Esperado</span>
                <span style={{ color: '#10b981', fontWeight: '600' }}>
                  {formatCurrency(data.valorEsperado)}
                </span>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label
                style={{
                  display: 'block',
                  color: '#cbd5e1',
                  fontSize: '0.85rem',
                  marginBottom: '6px'
                }}
              >
                Valor Pago (R$)
              </label>
              <input
                type="number"
                step="0.01"
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--tax-glass-border)',
                  color: '#fff',
                  padding: '10px',
                  borderRadius: '6px',
                  outline: 'none'
                }}
                value={valorPago}
                onChange={(e) => setValorPago(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  color: '#cbd5e1',
                  fontSize: '0.85rem',
                  marginBottom: '6px'
                }}
              >
                Data do Pagamento
              </label>
              <input
                type="date"
                style={{
                  width: '100%',
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--tax-glass-border)',
                  color: '#fff',
                  padding: '10px',
                  borderRadius: '6px',
                  outline: 'none'
                }}
                value={dataPagamento}
                onChange={(e) => setDataPagamento(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="settings-modal-actions payment-modal-actions">
            <button type="button" className="btn-modal-cancel" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn-modal-confirm success">
              Confirmar Pagamento
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

TaxesPaymentModal.propTypes = {
  data: PropTypes.shape({
    monthKey: PropTypes.string,
    valorEsperado: PropTypes.number
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired
}
