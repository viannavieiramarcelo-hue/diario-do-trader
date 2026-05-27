import { formatCurrency } from '../utils/math'
import { formatFiscalDate, formatMonthName, getPaymentStatus } from '../utils/fiscalUi'
import { RotateCcw } from 'lucide-react'
import DataFetchError from '../components/DataFetchError'
import TaxesConfirmModal from '../components/taxes/TaxesConfirmModal'
import TaxesPaymentModal from '../components/taxes/TaxesPaymentModal'
import TaxesSkeleton from '../components/taxes/TaxesSkeleton'
import { useTaxesPage } from '../hooks/useTaxesPage'
import './TaxesPage.css'

/**
 * TaxesPage - Fiscal Control Dashboard
 */
function TaxesPage() {
  const {
    tradesLoading,
    tradesError,
    refreshTrades,
    selectedYear,
    setSelectedYear,
    paymentModal,
    confirmModal,
    closeConfirmModal,
    darfPayments,
    darfLoadError,
    darfLoaded,
    fiscalHistory,
    isLoading,
    availableYears,
    nextPendingDarf,
    accumulatedLoss,
    yearlyStats,
    handleRegisterPayment,
    closePaymentModal,
    handleSubmitPayment,
    handleUndoPayment
  } = useTaxesPage()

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
        {darfLoadError && darfLoaded && (
          <div className="taxes-load-error" role="alert">
            {darfLoadError}
          </div>
        )}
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
                          {formatFiscalDate(nextPendingDarf.vencimentoDarf)}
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
                          const status = getPaymentStatus(darfPayments, month.monthKey)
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
                                {month.darfAPagar > 0
                                  ? formatFiscalDate(month.vencimentoDarf)
                                  : '-'}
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

      {paymentModal.open && paymentModal.data && (
        <TaxesPaymentModal
          data={paymentModal.data}
          onClose={closePaymentModal}
          onSubmit={handleSubmitPayment}
        />
      )}

      <TaxesConfirmModal modal={confirmModal} onCancel={closeConfirmModal} />
    </div>
  )
}

export default TaxesPage
