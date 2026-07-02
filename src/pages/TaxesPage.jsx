import { formatCurrency } from '../utils/math'
import {
  formatFiscalDate,
  formatMonthName,
  resolveCompetenceStatus
} from '../utils/fiscalUi'
import {
  CalendarClock,
  CheckCircle2,
  Receipt,
  RotateCcw,
  Shield,
  Wallet
} from 'lucide-react'
import DataFetchError from '../components/DataFetchError'
import TaxesConfirmModal from '../components/taxes/TaxesConfirmModal'
import TaxesOpeningLossSection from '../components/taxes/TaxesOpeningLossSection'
import TaxesPaymentModal from '../components/taxes/TaxesPaymentModal'
import TaxesSkeleton from '../components/taxes/TaxesSkeleton'
import { useTaxesPage } from '../hooks/useTaxesPage'
import './TaxesPage.css'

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
    openingLossDayTrade,
    openingLossSwingTrade,
    openingLossLoaded,
    saveOpeningLossDayTrade,
    saveOpeningLossSwingTrade,
    yearlyStats,
    handleRegisterPayment,
    closePaymentModal,
    handleSubmitPayment,
    handleUndoPayment
  } = useTaxesPage()

  const visibleMonths = (fiscalHistory ?? [])
    .filter((month) => month.darfAPagar > 0 || month.lucroLiquido !== 0)
    .sort((a, b) => b.monthKey.localeCompare(a.monthKey))

  const hasLossCredit = accumulatedLoss.total > 0

  return (
    <div className="taxes-page">
      <header className="taxes-page__hero">
        <div className="taxes-page__hero-main">
          <div className="taxes-page__badge" aria-hidden="true">
            <Receipt size={24} strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="taxes-page__title">IRPF &amp; DARF</h1>
            <p className="taxes-page__subtitle">
              Competências mensais, compensação de prejuízo e controle de pagamentos.
            </p>
          </div>
        </div>

        <div className="taxes-page__year-nav" role="group" aria-label="Ano fiscal">
          {availableYears.map((year) => (
            <button
              key={year}
              type="button"
              className={`taxes-page__year-pill ${selectedYear === year ? 'is-active' : ''}`}
              aria-pressed={selectedYear === year}
              onClick={() => setSelectedYear(year)}
            >
              {year}
            </button>
          ))}
        </div>
      </header>

      <div className="taxes-page__content">
        {darfLoadError && darfLoaded && (
          <div className="taxes-page__alert" role="alert">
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
            <div className="taxes-page__bento">
              <TaxesOpeningLossSection
                dayTradeLoss={openingLossDayTrade}
                swingTradeLoss={openingLossSwingTrade}
                loaded={openingLossLoaded}
                onSaveDayTrade={saveOpeningLossDayTrade}
                onSaveSwingTrade={saveOpeningLossSwingTrade}
                accumulatedLoss={accumulatedLoss}
              />

              <article
                className={`taxes-kpi taxes-kpi--deadline ${nextPendingDarf ? 'has-pending' : 'is-clear'}`}
              >
                <header className="taxes-kpi__head">
                  <CalendarClock size={16} aria-hidden="true" />
                  <span>Próximo vencimento</span>
                  {nextPendingDarf && <span className="taxes-kpi__chip">Pendente</span>}
                </header>

                {nextPendingDarf ? (
                  <>
                    <p className="taxes-kpi__value">{formatCurrency(nextPendingDarf.darfAPagar)}</p>
                    <dl className="taxes-kpi__meta">
                      <div>
                        <dt>Competência</dt>
                        <dd>{formatMonthName(nextPendingDarf.monthKey)}</dd>
                      </div>
                      <div>
                        <dt>Vencimento</dt>
                        <dd className="is-highlight">
                          {formatFiscalDate(nextPendingDarf.vencimentoDarf)}
                        </dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <div className="taxes-kpi__empty">
                    <CheckCircle2 size={28} aria-hidden="true" />
                    <p>Sem DARF pendente em {selectedYear}</p>
                    <span>Você está em dia neste ano.</span>
                  </div>
                )}
              </article>

              <article className={`taxes-kpi taxes-kpi--loss ${hasLossCredit ? 'has-credit' : ''}`}>
                <header className="taxes-kpi__head">
                  <Shield size={16} aria-hidden="true" />
                  <span>Prejuízo acumulado</span>
                  {hasLossCredit && <span className="taxes-kpi__chip is-purple">Escudo fiscal</span>}
                </header>
                <p className="taxes-kpi__value">{formatCurrency(accumulatedLoss.total)}</p>
                <p className="taxes-kpi__caption">
                  {hasLossCredit
                    ? 'Disponível para compensar lucros futuros'
                    : 'Nenhum crédito fiscal no momento'}
                </p>
                {hasLossCredit && (
                  <div className="taxes-kpi__split">
                    <span>DT {formatCurrency(accumulatedLoss.dayTrade)}</span>
                    <span>ST {formatCurrency(accumulatedLoss.swingTrade)}</span>
                  </div>
                )}
              </article>

              <article className="taxes-kpi taxes-kpi--paid">
                <header className="taxes-kpi__head">
                  <Wallet size={16} aria-hidden="true" />
                  <span>Impostos pagos</span>
                  <span className="taxes-kpi__chip is-muted">{selectedYear}</span>
                </header>
                <p className="taxes-kpi__value">{formatCurrency(yearlyStats.paid)}</p>
                <p className="taxes-kpi__caption">
                  {darfPayments.filter((p) => p.status === 'PAGO').length} pagamentos ·{' '}
                  {yearlyStats.months} competências ativas
                </p>
                <p className="taxes-kpi__footnote">
                  DARF devido no ano: {formatCurrency(yearlyStats.darfDue)}
                </p>
              </article>
            </div>

            <section className="taxes-ledger" aria-labelledby="taxes-ledger-title">
              <header className="taxes-ledger__head">
                <div>
                  <h2 id="taxes-ledger-title" className="taxes-ledger__title">
                    Histórico de competências
                  </h2>
                  <p className="taxes-ledger__subtitle">
                    Day Trade (20%) e Swing Trade (15%) consolidados por mês.
                  </p>
                </div>
                <span className="taxes-ledger__count">{visibleMonths.length} registros</span>
              </header>

              <div className="taxes-ledger__table-wrap">
                {visibleMonths.length > 0 ? (
                  <table className="taxes-ledger__table">
                    <thead>
                      <tr>
                        <th>Competência</th>
                        <th>Day Trade</th>
                        <th>Swing</th>
                        <th>DARF</th>
                        <th>Vencimento</th>
                        <th>Status</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleMonths.map((month) => {
                        const { code: statusCode, label: statusLabel } = resolveCompetenceStatus(
                          month,
                          darfPayments
                        )
                        const isPaid = statusCode === 'PAGO'
                        const isPending = statusCode === 'PENDENTE'
                        const dt = month.dayTrade
                        const st = month.swingTrade

                        return (
                          <tr key={month.monthKey} className={isPending ? 'is-pending' : ''}>
                            <td className="taxes-ledger__month">{formatMonthName(month.monthKey)}</td>
                            <td className="taxes-ledger__num">
                              <span
                                className={
                                  dt.lucroLiquido >= 0 ? 'is-positive' : 'is-negative'
                                }
                              >
                                {formatCurrency(dt.lucroLiquido)}
                              </span>
                              {dt.prejuizoAcumulado > 0 && (
                                <small>Saldo {formatCurrency(dt.prejuizoAcumulado)}</small>
                              )}
                            </td>
                            <td className="taxes-ledger__num">
                              {st.tradesCount > 0 ? (
                                <>
                                  <span
                                    className={
                                      st.lucroLiquido >= 0 ? 'is-positive' : 'is-negative'
                                    }
                                  >
                                    {formatCurrency(st.lucroLiquido)}
                                  </span>
                                  {st.isento && <small className="is-exempt">Isento</small>}
                                </>
                              ) : (
                                <span className="is-muted">—</span>
                              )}
                            </td>
                            <td className="taxes-ledger__num taxes-ledger__darf">
                              {month.darfAPagar > 0 ? formatCurrency(month.darfAPagar) : '—'}
                            </td>
                            <td>
                              {month.darfAPagar > 0
                                ? formatFiscalDate(month.vencimentoDarf)
                                : '—'}
                            </td>
                            <td>
                              <span className={`taxes-status is-${statusCode.toLowerCase()}`}>
                                {statusLabel}
                              </span>
                            </td>
                            <td className="taxes-ledger__actions">
                              {month.darfAPagar > 0 && !isPaid && (
                                <button
                                  type="button"
                                  className="taxes-btn taxes-btn--primary"
                                  onClick={() => handleRegisterPayment(month)}
                                >
                                  Registrar
                                </button>
                              )}
                              {isPaid && (
                                <button
                                  type="button"
                                  className="taxes-btn taxes-btn--ghost"
                                  title="Desfazer pagamento"
                                  onClick={() => handleUndoPayment(month)}
                                >
                                  <RotateCcw size={14} aria-hidden="true" />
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
                  <div className="taxes-ledger__empty">
                    <Receipt size={32} strokeWidth={1.5} aria-hidden="true" />
                    <h3>Sem registros em {selectedYear}</h3>
                    <p>Suas operações aparecerão aqui conforme forem registradas no diário.</p>
                  </div>
                )}
              </div>
            </section>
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
