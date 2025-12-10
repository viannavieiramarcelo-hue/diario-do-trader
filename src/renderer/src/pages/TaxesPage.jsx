import { useState, useEffect, useMemo } from 'react'
import { useFiscalData } from '../hooks/useFiscalData'
import { formatCurrency } from '../utils/math'
import './TaxesPage.css'

/**
 * TaxesPage - Fiscal Control Dashboard
 *
 * Displays DARF payment status, accumulated losses, and payment history
 */
function TaxesPage() {
  const [trades, setTrades] = useState([])
  const [isLoadingTrades, setIsLoadingTrades] = useState(true)
  const [darfPayments, setDarfPayments] = useState([])
  const [selectedYear] = useState(new Date().getFullYear())
  const [paymentModal, setPaymentModal] = useState({ open: false, data: null })

  // Fetch trades on mount
  useEffect(() => {
    const fetchTrades = async () => {
      try {
        const res = await window.api.getTrades()
        if (res.success) {
          setTrades(res.data)
        }
      } catch (error) {
        console.error('Erro ao buscar trades:', error)
      } finally {
        setIsLoadingTrades(false)
      }
    }

    fetchTrades()
  }, [])

  // Fetch DARF payments
  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const res = await window.api.fiscal.getByYear(selectedYear)
        if (res.success) {
          setDarfPayments(res.data || [])
        }
      } catch (error) {
        console.error('Erro ao buscar pagamentos:', error)
      }
    }

    fetchPayments()
  }, [selectedYear])

  // Process fiscal data
  const { fiscalHistory, fiscalSummary, isLoading: isFiscalLoading } = useFiscalData(
    trades,
    selectedYear
  )

  const isLoading = isLoadingTrades || isFiscalLoading

  // Available years - current year only
  const currentYear = new Date().getFullYear()

  // Find next pending DARF
  const nextPendingDarf = useMemo(() => {
    if (!fiscalHistory || fiscalHistory.length === 0) return null

    const now = new Date()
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
    let totalSaved = 0

    darfPayments.forEach((payment) => {
      if (payment.status === 'PAGO') {
        totalPaid += payment.valor_pago || 0
      }
    })

    // Calculate saved from loss compensation
    fiscalHistory.forEach((month) => {
      if (month.prejuizoAnterior > 0 && month.lucroLiquido > 0) {
        const compensated = Math.min(month.prejuizoAnterior, month.lucroLiquido)
        // Saved = compensated * tax rate (20%)
        totalSaved += compensated * 0.2
      }
    })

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
      const res = await window.api.fiscal.save({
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
        const updated = await window.api.fiscal.getByYear(selectedYear)
        if (updated.success) {
          setDarfPayments(updated.data || [])
        }
        setPaymentModal({ open: false, data: null })
      }
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error)
    }
  }

  return (
    <div className="taxes-page-container">
      <header className="app-header">
        <h1>Controle Fiscal</h1>
      </header>

      <div className="taxes-content">
        {isLoading ? (
          <TaxesSkeleton />
        ) : (
          <>
            {/* Top Cards Row */}
            <div className="taxes-top-cards">
              {/* Card 1: Próximo Vencimento */}
              <div className="tax-card">
                <span className="tax-card-title">
                  Próximo Vencimento
                </span>
                {nextPendingDarf ? (
                  <>
                    <span className="tax-card-value pending">
                      {formatCurrency(nextPendingDarf.darfAPagar)}
                    </span>
                    <span className="tax-card-description">
                      Referente a {formatMonthName(nextPendingDarf.monthKey)}
                    </span>
                    <span className="tax-card-sub">
                      Vence em{' '}
                      <span className="highlight">{formatDate(nextPendingDarf.vencimentoDarf)}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="tax-card-value">R$ 0,00</span>
                    <span className="tax-card-description">Nenhum DARF pendente</span>
                  </>
                )}
              </div>

              {/* Card 2: Prejuízo a Compensar */}
              <div className="tax-card">
                <span className="tax-card-title">
                  Prejuízo a Compensar
                </span>
                <span className="tax-card-value loss">{formatCurrency(accumulatedLoss)}</span>
                <span className="tax-card-description">
                  Saldo disponível para abater lucros futuros
                </span>
                <div className="tax-progress-container">
                  <div className="tax-progress-bar">
                    <div
                      className="tax-progress-fill"
                      style={{ width: `${Math.min((accumulatedLoss / 10000) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <span className="tax-progress-label">
                    {accumulatedLoss > 0 ? 'Prejuízo acumulado' : 'Sem prejuízo a compensar'}
                  </span>
                </div>
              </div>

              {/* Card 3: Status Anual */}
              <div className="tax-card">
                <span className="tax-card-title">
                  Status Anual
                </span>
                <div className="tax-stats-row">
                  <span className="tax-stats-label">Total Pago</span>
                  <span className="tax-stats-value positive">
                    {formatCurrency(yearlyStats.paid)}
                  </span>
                </div>
                <div className="tax-stats-row">
                  <span className="tax-stats-label">Economizado (Prejuízo)</span>
                  <span className="tax-stats-value saved">{formatCurrency(yearlyStats.saved)}</span>
                </div>
              </div>
            </div>

            {/* History Table Card */}
            <div className="taxes-table-card">
              <div className="taxes-table-header">
                <span className="taxes-table-title">Histórico de DARF</span>
              </div>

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

                        return (
                          <tr key={month.monthKey}>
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
                                <span className="status-badge pendente">Prejuízo</span>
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
                                  className="action-btn"
                                  onClick={() => handleRegisterPayment(month)}
                                >
                                  Informar Pagamento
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
                  <span className="taxes-empty-icon">📋</span>
                  <h3 className="taxes-empty-title">Nenhum registro fiscal</h3>
                  <p className="taxes-empty-description">
                    Os dados fiscais serão exibidos aqui assim que houver trades fechados.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Payment Modal */}
      {paymentModal.open && (
        <PaymentModal
          data={paymentModal.data}
          formatMonthName={formatMonthName}
          formatDate={formatDate}
          onClose={() => setPaymentModal({ open: false, data: null })}
          onSubmit={handleSubmitPayment}
        />
      )}
    </div>
  )
}

/**
 * Payment Modal Component
 */
function PaymentModal({ data, formatMonthName, formatDate, onClose, onSubmit }) {
  const [valorPago, setValorPago] = useState(data?.valorEsperado?.toString() || '')
  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().split('T')[0])

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit(valorPago, dataPagamento)
  }

  return (
    <div className="payment-modal-overlay" onClick={onClose}>
      <div className="payment-modal" onClick={(e) => e.stopPropagation()}>
        <div className="payment-modal-header">
          <span className="payment-modal-title">Registrar Pagamento</span>
          <button className="payment-modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="payment-modal-info">
          <div className="payment-info-row">
            <span className="payment-info-label">Competência</span>
            <span className="payment-info-value">{formatMonthName(data.monthKey)}</span>
          </div>
          <div className="payment-info-row">
            <span className="payment-info-label">Valor Esperado</span>
            <span className="payment-info-value">{formatCurrency(data.valorEsperado)}</span>
          </div>
          <div className="payment-info-row">
            <span className="payment-info-label">Vencimento</span>
            <span className="payment-info-value">{formatDate(data.vencimento)}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="payment-form-group">
            <label className="payment-form-label">Valor Pago (R$)</label>
            <input
              type="number"
              step="0.01"
              className="payment-form-input"
              value={valorPago}
              onChange={(e) => setValorPago(e.target.value)}
              required
            />
          </div>

          <div className="payment-form-group">
            <label className="payment-form-label">Data do Pagamento</label>
            <input
              type="date"
              className="payment-form-input"
              value={dataPagamento}
              onChange={(e) => setDataPagamento(e.target.value)}
              required
            />
          </div>

          <div className="payment-modal-actions">
            <button type="button" className="payment-btn-cancel" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="payment-btn-confirm">
              Confirmar Pagamento
            </button>
          </div>
        </form>
      </div>
    </div>
  )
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
