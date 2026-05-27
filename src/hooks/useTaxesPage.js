import { useState, useMemo, useCallback } from 'react'

import { useFiscalData } from './useFiscalData'
import { useDarfPayments } from './useDarfPayments'
import { useTrades } from './useTrades'
import { formatFiscalDate, formatMonthName } from '../utils/fiscalUi'

/**
 * Estado derivado e ações da TaxesPage (IRPF / DARF).
 */
export function useTaxesPage() {
  const { trades, isLoading: tradesLoading, error: tradesError, refreshTrades } = useTrades()
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [paymentModal, setPaymentModal] = useState({ open: false, data: null })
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

  const {
    payments: darfPayments,
    loaded: darfLoaded,
    loadError: darfLoadError,
    savePayment
  } = useDarfPayments(selectedYear)

  const showConfirmation = useCallback((config) => {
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
  }, [])

  const closeConfirmModal = useCallback(() => {
    setConfirmModal((prev) => ({ ...prev, open: false }))
  }, [])

  const {
    fiscalHistory,
    fiscalSummary,
    isLoading: isFiscalLoading
  } = useFiscalData(trades, { year: selectedYear })

  const isLoading = (tradesLoading && !tradesError) || isFiscalLoading || !darfLoaded

  const currentYear = new Date().getFullYear()
  const availableYears = useMemo(() => {
    const years = []
    for (let y = currentYear; y >= currentYear - 5; y--) {
      years.push(y)
    }
    return years
  }, [currentYear])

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

  const accumulatedLoss = useMemo(() => {
    if (!fiscalSummary) return 0
    return fiscalSummary.prejuizoAcumuladoAtual
  }, [fiscalSummary])

  const yearlyStats = useMemo(() => {
    if (!fiscalHistory) return { paid: 0, saved: 0 }

    let totalPaid = 0
    let theoreticalTax = 0

    darfPayments.forEach((payment) => {
      if (payment.status === 'PAGO') {
        totalPaid += payment.valor_pago || 0
      }
    })

    fiscalHistory.forEach((month) => {
      if (month.lucroLiquido > 0) {
        theoreticalTax += month.lucroLiquido * 0.2
      }
    })

    const totalSaved = Math.max(0, theoreticalTax - totalPaid)

    return { paid: totalPaid, saved: totalSaved }
  }, [fiscalHistory, darfPayments])

  const handleRegisterPayment = useCallback((month) => {
    setPaymentModal({
      open: true,
      data: {
        monthKey: month.monthKey,
        tipo: 'DAY_TRADE',
        valorEsperado: month.darfAPagar,
        vencimento: month.vencimentoDarf
      }
    })
  }, [])

  const closePaymentModal = useCallback(() => {
    setPaymentModal({ open: false, data: null })
  }, [])

  const handleSubmitPayment = useCallback(
    async (valorPago, dataPagamento) => {
      if (!paymentModal.data) return

      try {
        const ok = await savePayment({
          monthKey: paymentModal.data.monthKey,
          tipo: paymentModal.data.tipo,
          valorEsperado: paymentModal.data.valorEsperado,
          valorPago: parseFloat(valorPago),
          dataVencimento: formatFiscalDate(paymentModal.data.vencimento),
          dataPagamento,
          status: 'PAGO'
        })

        if (ok) {
          setPaymentModal({ open: false, data: null })
        }
      } catch (error) {
        console.error('Erro ao registrar pagamento:', error)
      }
    },
    [paymentModal.data, savePayment]
  )

  const handleUndoPayment = useCallback(
    async (month) => {
      const confirmed = await showConfirmation({
        title: 'Desfazer Pagamento?',
        message: `Deseja cancelar a baixa do pagamento de ${formatMonthName(month.monthKey)}? O status voltará para PENDENTE.`,
        type: 'warning',
        confirmText: 'Sim, desfazer',
        cancelText: 'Cancelar'
      })

      if (!confirmed) return

      try {
        await savePayment({
          monthKey: month.monthKey,
          tipo: 'DAY_TRADE',
          valorEsperado: month.darfAPagar,
          valorPago: null,
          dataVencimento: formatFiscalDate(month.vencimentoDarf),
          dataPagamento: null,
          status: 'PENDENTE'
        })
      } catch (error) {
        console.error('Erro ao desfazer pagamento:', error)
      }
    },
    [savePayment, showConfirmation]
  )

  return {
    trades,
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
  }
}
