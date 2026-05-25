import { useState, useEffect, useMemo } from 'react'
import PropTypes from 'prop-types'
import { useFiscalData } from '../hooks/useFiscalData'
import { formatCurrency } from '../utils/math'
import { RotateCcw } from '../components/Icons'
import DataFetchError from '../components/DataFetchError'
import { useTrades } from '../hooks/useTrades'
import { api } from '../services/apiClient'
import './TaxesPage.css'

/**
 * TaxesPage - Fiscal Control Dashboard
 *
 * Displays DARF payment status, accumulated losses, and payment history
 */
function TaxesPage() {
  const { trades, isLoading: tradesLoading, error: tradesError, refreshTrades } = useTrades()
  const [darfPayments, setDarfPayments] = useState([])
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [paymentModal, setPaymentModal] = useState({ open: false, data: null })

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState({
    open: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    onConfirm: null,
    showCancel: true
  })

  // Helper to show confirmation
  const showConfirmation = (config) => {
    return new Promise((resolve) => {
      setConfirmModal({
        open: true,
        title: config.title || 'Confirmar',
        message: config.message || '',
        type: config.type || 'warning',
        confirmText: config.confirmText || 'Confirmar',
        cancelText: config.cancelText || 'Cancelar',
        showCancel: config.showCancel !== false,
        onConfirm: () => {
          setConfirmModal((prev) => ({ ...prev, open: false }))
          resolve(true)
        }
      })
    })
  }

  // Fetch DARF payments
  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const res = await api.fiscal.getByYear(selectedYear)
        if (res.success) {
          setDarfPayments(res.data || [])
        }
      } catch (error) {
        console.error('Erro ao buscar pagamentos:', error)
      }
    }

    fetchPayments()
  }, [selectedYear])

  // Process fiscal data (consolidated: Day Trade + Swing Trade)
  const {
    fiscalHistory,
    fiscalSummary,
    isLoading: isFiscalLoading
  } = useFiscalData(trades, { year: selectedYear })

  const isLoading = (tradesLoading && !tradesError) || isFiscalLoading

  // Available years for selector
  const currentYear = new Date().getFullYear()
  const availableYears = useMemo(() => {
    const years = []
    for (let y = currentYear; y >= currentYear - 5; y--) {
      years.push(y)
    }
    return years
  }, [currentYear])

  // Find next pending DARF
  const nextPendingDarf = useMemo(() => {
    if (!fiscalHistory || fiscalHistory.length === 0) return null

    const pending = fiscalHistory
      .filter((month) => month.darfAPagar > 0)
      .filter((month) => {
        const payment = darfPayments.find(
          (p) => p.month_key === month.monthKey && p.status === 'PAGO'
        )
        return !payment
      })
      .sort((a, b) => new Date(a.vencimentoDarf) - new Date(b.vencimentoDarf))

    return pending[0] || null
  }, [fiscalHistory, darfPayments])

  // Calculate accumulated loss
  const accumulatedLoss = useMemo(() => {
    if (!fiscalSummary) return 0
    return fiscalSummary.prejuizoAcumuladoAtual
  }, [fiscalSummary])

  // Calculate yearly stats
  const yearlyStats = useMemo(() => {
    if (!fiscalHistory) return { paid: 0, saved: 0 }

    let totalPaid = 0
    let theoreticalTax = 0

    // Sum actual payments made
    darfPayments.forEach((payment) => {
      if (payment.status === 'PAGO') {
        totalPaid += payment.valor_pago || 0
      }
    })

    // Calculate theoretical tax (as if there were no accumulated losses to compensate)
    fiscalHistory.forEach((month) => {
      if (month.lucroLiquido > 0) {
        // Theoretical tax = full profit * tax rate (without loss compensation)
        theoreticalTax += month.lucroLiquido * 0.2
      }
    })

    // Savings = theoretical tax - actual paid
    const totalSaved = Math.max(0, theoreticalTax - totalPaid)

    return { paid: totalPaid, saved: totalSaved }
  }, [fiscalHistory, darfPayments])

  // Format month name
  const formatMonthName = (monthKey) => {
    const [year, month] = monthKey.split('-')
    const months = [
      'Janeiro',
      'Fevereiro',
      'Março',
      'Abril',
      'Maio',
      'Junho',
      'Julho',
      'Agosto',
      'Setembro',
      'Outubro',
      'Novembro',
      'Dezembro'
    ]
    return `${months[parseInt(month, 10) - 1]} ${year}`
  }

  // Format date
  const formatDate = (date) => {
    if (!date) return '-'
    const d = new Date(date)
    return d.toLocaleDateString('pt-BR')
  }

  // Get payment status for a month
  const getPaymentStatus = (monthKey, tipo = 'DAY_TRADE') => {
    const payment = darfPayments.find((p) => p.month_key === monthKey && p.tipo === tipo)
    if (payment) {
      return payment.status
    }
    return 'PENDENTE'
  }

  // Handle payment registration
  const handleRegisterPayment = (month) => {
    setPaymentModal({
      open: true,
      data: {
        monthKey: month.monthKey,
        tipo: 'DAY_TRADE',
        valorEsperado: month.darfAPagar,
        vencimento: month.vencimentoDarf
      }
    })
  }

  // Submit payment
  const handleSubmitPayment = async (valorPago, dataPagamento) => {
    if (!paymentModal.data) return

    try {
      const res = await api.fiscal.save({
        monthKey: paymentModal.data.monthKey,
        tipo: paymentModal.data.tipo,
        valorEsperado: paymentModal.data.valorEsperado,
        valorPago: parseFloat(valorPago),
        dataVencimento: formatDate(paymentModal.data.vencimento),
        dataPagamento,
        status: 'PAGO'
      })

      if (res.success) {
        // Refresh payments
        const updated = await api.fiscal.getByYear(selectedYear)
        if (updated.success) {
          setDarfPayments(updated.data || [])
        }
        setPaymentModal({ open: false, data: null })
      }
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error)
    }
  }

  // Handle undo payment
  const handleUndoPayment = async (month) => {
    const confirmed = await showConfirmation({
      title: 'Desfazer Pagamento?',
      message: `Deseja cancelar a baixa do pagamento de ${formatMonthName(month.monthKey)}? O status voltará para PENDENTE.`,
      type: 'warning',
      confirmText: 'Sim, desfazer',
      cancelText: 'Cancelar'
    })

    if (!confirmed) return

    try {
      const res = await api.fiscal.save({
        monthKey: month.monthKey,
        tipo: 'DAY_TRADE',
        valorEsperado: month.darfAPagar,
        valorPago: null,
        dataVencimento: formatDate(month.vencimentoDarf),
        dataPagamento: null,
        status: 'PENDENTE'
      })

      if (res.success) {
        // Refresh payments
        const updated = await api.fiscal.getByYear(selectedYear)
        if (updated.success) {
          setDarfPayments(updated.data || [])
        }
      }
    } catch (error) {
      console.error('Erro ao desfazer pagamento:', error)
    }
  }

  return (
    <div className="taxes-page-container">
      <header className="app-header">
        <h1>Controle Fiscal</h1>
        <div className="year-selector">
          <label htmlFor="year-select">Ano:</label>
          <select
            id="year-select"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
          >
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="taxes-content">
        {tradesError && !tradesLoading ? (
          <DataFetchError
            title="Não foi possível carregar os dados fiscais"
            message={tradesError}
            onRetry={() => void refreshTrades({ notifyOnError: true, showLoading: true })}
          />
        ) : isLoading ? (
          <TaxesSkeleton />
        ) : (
          <>
            {/* Top Cards Row */}
            <div className="taxes-top-cards">
              {/* Card 1: Próximo Vencimento */}
              <div className={`tax-card deadline-card ${nextPendingDarf ? 'has-pending' : ''}`}>
                <div className="deadline-header">
                  <span className="tax-card-title">Próximo Vencimento</span>
                  {nextPendingDarf && <span className="deadline-urgency-badge">Pendente</span>}
                </div>
                {nextPendingDarf ? (
                  <div className="deadline-content">
                    <div className="deadline-value-row">
                      <span className="deadline-value">
                        {formatCurrency(nextPendingDarf.darfAPagar)}
                      </span>
                    </div>
                    <div className="deadline-details">
                      <div className="deadline-detail-item">
                        <span className="deadline-detail-label">Competência</span>
                        <span className="deadline-detail-value">
                          {formatMonthName(nextPendingDarf.monthKey)}
                        </span>
                      </div>
                      <div className="deadline-detail-item">
                        <span className="deadline-detail-label">Vencimento</span>
                        <span className="deadline-detail-value highlight">
                          {formatDate(nextPendingDarf.vencimentoDarf)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="deadline-content empty">
                    <div className="deadline-empty-icon">✓</div>
                    <span className="deadline-empty-text">Nenhum pagamento pendente</span>
                    <span className="deadline-empty-subtext">Você está em dia!</span>
                  </div>
                )}
              </div>

              {/* Card 2: Prejuízo a Compensar */}
              <div
                className={`tax-card loss-card-v2 ${accumulatedLoss < 0 ? 'has-credit' : 'no-credit'}`}
              >
                <div className="loss-header">
                  <span className="tax-card-title">Prejuízo Acumulado</span>
                  {accumulatedLoss < 0 && <span className="loss-credit-badge">Crédito Ativo</span>}
                </div>
                <div className="loss-content">
                  <span className="loss-value">{formatCurrency(Math.abs(accumulatedLoss))}</span>
                  <span className="loss-subtitle">
                    {accumulatedLoss < 0 ? 'disponível para compensação' : 'sem crédito fiscal'}
                  </span>
                </div>
                <div className="loss-footer">
                  <div className="loss-indicator">
                    <div
                      className="loss-indicator-fill"
                      style={{
                        width: `${Math.min((Math.abs(accumulatedLoss) / 50000) * 100, 100)}%`
                      }}
                    ></div>
                  </div>
                  <span className="loss-indicator-label">
                    {accumulatedLoss < 0 ? 'Escudo fiscal ativo' : 'Nenhum prejuízo acumulado'}
                  </span>
                </div>
              </div>

              {/* Card 3: Status Anual */}
              <div className="tax-card annual-card">
                <div className="annual-header">
                  <span className="tax-card-title">Impostos Pagos</span>
                  <span className="annual-year-badge">{selectedYear}</span>
                </div>
                <div className="annual-value-container">
                  <span className="annual-value">{formatCurrency(yearlyStats.paid)}</span>
                  <span className="annual-subtitle">
                    {darfPayments.filter((p) => p.status === 'PAGO').length} pagamentos realizados
                  </span>
                </div>
                <div className="annual-footer">
                  <div className="annual-status-dot"></div>
                  <span>Controle em dia</span>
                </div>
              </div>
            </div>

            {/* History Table Card */}
            <div className="taxes-table-card">
              <div className="taxes-table-header">
                <span className="taxes-table-title">Histórico de Competências</span>
                <span className="taxes-table-count">
                  {fiscalHistory?.filter((m) => m.darfAPagar > 0 || m.lucroLiquido !== 0).length ||
                    0}{' '}
                  registros
                </span>
              </div>

              <div className="taxes-table-wrapper">
                {fiscalHistory && fiscalHistory.length > 0 ? (
                  <table className="taxes-table">
                    <thead>
                      <tr>
                        <th>Competência</th>
                        <th>Valor DARF</th>
                        <th>Vencimento</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {fiscalHistory
                        .filter((month) => month.darfAPagar > 0 || month.lucroLiquido !== 0)
                        .sort((a, b) => b.monthKey.localeCompare(a.monthKey))
                        .map((month) => {
                          const status = getPaymentStatus(month.monthKey)
                          const isPaid = status === 'PAGO'
                          const isExempt = month.darfAPagar === 0 && month.lucroLiquido > 0
                          const isPending = status === 'PENDENTE' && month.darfAPagar > 0

                          return (
                            <tr key={month.monthKey} className={isPending ? 'pending-row' : ''}>
                              <td className="table-month">{formatMonthName(month.monthKey)}</td>
                              <td className="table-valor">
                                {month.darfAPagar > 0 ? formatCurrency(month.darfAPagar) : '-'}
                              </td>
                              <td className="table-vencimento">
                                {month.darfAPagar > 0 ? formatDate(month.vencimentoDarf) : '-'}
                              </td>
                              <td>
                                {isExempt ? (
                                  <span className="status-badge isento">Isento</span>
                                ) : month.lucroLiquido < 0 ? (
                                  <span className="status-badge acumulado">Acumulado</span>
                                ) : (
                                  <span className={`status-badge ${status.toLowerCase()}`}>
                                    {status === 'PENDENTE'
                                      ? 'Pendente'
                                      : status === 'PAGO'
                                        ? 'Pago'
                                        : 'Atrasado'}
                                  </span>
                                )}
                              </td>
                              <td>
                                {month.darfAPagar > 0 && !isPaid && (
                                  <button
                                    className="btn-outline-primary small"
                                    onClick={() => handleRegisterPayment(month)}
                                  >
                                    Pagar
                                  </button>
                                )}

                                {isPaid && (
                                  <button
                                    className="btn-outline-primary small"
                                    style={{
                                      borderColor: 'var(--tax-glass-border)',
                                      color: '#94a3b8'
                                    }}
                                    title="Desfazer pagamento"
                                    onClick={() => handleUndoPayment(month)}
                                  >
                                    <RotateCcw
                                      width={14}
                                      height={14}
                                      style={{ marginRight: '6px' }}
                                    />
                                    Desfazer
                                  </button>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                    </tbody>
                  </table>
                ) : (
                  <div className="taxes-empty-state">
                    <span className="taxes-empty-icon">📂</span>
                    <h3 className="taxes-empty-title">Sem registros fiscais</h3>
                    <p className="taxes-empty-description">Suas operações aparecerão aqui.</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Payment Modal */}
      {paymentModal.open && (
        <PaymentModal
          data={paymentModal.data}
          formatMonthName={formatMonthName}
          onClose={() => setPaymentModal({ open: false, data: null })}
          onSubmit={handleSubmitPayment}
        />
      )}

      {/* Confirmation Modal */}
      {confirmModal.open && (
        <div className="confirm-modal-overlay">
          <div className={`confirm-modal ${confirmModal.type}`}>
            <div className="confirm-modal-header">
              <h3>{confirmModal.title}</h3>
            </div>
            <div className="confirm-modal-body">
              <p style={{ whiteSpace: 'pre-line' }}>{confirmModal.message}</p>
            </div>
            <div className="confirm-modal-actions">
              {confirmModal.showCancel && (
                <button
                  className="btn-modal-cancel"
                  onClick={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
                >
                  {confirmModal.cancelText}
                </button>
              )}
              <button
                className={`btn-modal-confirm ${confirmModal.type}`}
                onClick={confirmModal.onConfirm}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Payment Modal Component
 */
/**
 * Payment Modal Component
 */
function PaymentModal({ data, formatMonthName, onClose, onSubmit }) {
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

PaymentModal.propTypes = {
  data: PropTypes.shape({
    monthKey: PropTypes.string,
    valorEsperado: PropTypes.number
  }),
  formatMonthName: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired
}

/**
 * Loading Skeleton
 */
function TaxesSkeleton() {
  return (
    <>
      <div className="taxes-top-cards">
        {[1, 2, 3].map((i) => (
          <div key={i} className="taxes-skeleton-card">
            <div className="taxes-skeleton-title"></div>
            <div className="taxes-skeleton-value"></div>
            <div className="taxes-skeleton-sub"></div>
          </div>
        ))}
      </div>
      <div className="taxes-skeleton-card" style={{ flex: 1 }}>
        <div className="taxes-skeleton-title"></div>
        <div className="taxes-skeleton-value" style={{ width: '100%', height: '200px' }}></div>
      </div>
    </>
  )
}

export default TaxesPage
