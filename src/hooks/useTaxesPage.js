import { useState, useMemo, useCallback } from 'react'

import { useToast } from '../components/Toast'
import { DEFAULT_PREFERENCES } from '../services/defaultPreferences'
import { useFiscalData } from './useFiscalData'
import { useDarfPayments } from './useDarfPayments'
import { useTrades } from './useTrades'
import { useUserPreference } from './useUserPreference'
import { formatFiscalDate, formatMonthName } from '../utils/fiscalUi'

function parseNonNegativeNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

/**
 * Estado derivado e ações da TaxesPage (IRPF / DARF).
 */
export function useTaxesPage() {
  const toast = useToast()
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
    value: openingLossDayTrade,
    setValueAndPersist: persistOpeningLossDayTrade,
    loaded: openingLossDayTradeLoaded
  } = useUserPreference('fiscal_opening_loss_day_trade', {
    defaultValue: DEFAULT_PREFERENCES.fiscal_opening_loss_day_trade,
    parse: parseNonNegativeNumber,
    serialize: parseNonNegativeNumber
  })

  const {
    value: openingLossSwingTrade,
    setValueAndPersist: persistOpeningLossSwingTrade,
    loaded: openingLossSwingTradeLoaded
  } = useUserPreference('fiscal_opening_loss_swing_trade', {
    defaultValue: DEFAULT_PREFERENCES.fiscal_opening_loss_swing_trade,
    parse: parseNonNegativeNumber,
    serialize: parseNonNegativeNumber
  })

  const openingLossLoaded = openingLossDayTradeLoaded && openingLossSwingTradeLoaded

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
    globalFiscalSummary,
    isLoading: isFiscalLoading
  } = useFiscalData(trades, {
    year: selectedYear,
    openingLossDayTrade: openingLossLoaded ? openingLossDayTrade : 0,
    openingLossSwingTrade: openingLossLoaded ? openingLossSwingTrade : 0
  })

  const isLoading =
    (tradesLoading && !tradesError) || isFiscalLoading || !darfLoaded || !openingLossLoaded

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
    if (!globalFiscalSummary) return { total: 0, dayTrade: 0, swingTrade: 0 }

    return {
      total: globalFiscalSummary.prejuizoAcumuladoAtual,
      dayTrade: globalFiscalSummary.dayTrade?.prejuizoAtual ?? 0,
      swingTrade: globalFiscalSummary.swingTrade?.prejuizoAtual ?? 0
    }
  }, [globalFiscalSummary])

  const yearlyStats = useMemo(() => {
    if (!fiscalHistory) return { paid: 0, saved: 0, darfDue: 0, months: 0 }

    let totalPaid = 0
    let theoreticalTax = 0
    let darfDue = 0

    darfPayments.forEach((payment) => {
      if (payment.status === 'PAGO') {
        totalPaid += payment.valor_pago || 0
      }
    })

    fiscalHistory.forEach((month) => {
      darfDue += month.darfAPagar || 0
      if (month.lucroLiquido > 0) {
        theoreticalTax += month.lucroLiquido * 0.2
      }
    })

    const totalSaved = Math.max(0, theoreticalTax - totalPaid)
    const activeMonths = fiscalHistory.filter(
      (month) => month.darfAPagar > 0 || month.lucroLiquido !== 0
    ).length

    return { paid: totalPaid, saved: totalSaved, darfDue, months: activeMonths }
  }, [fiscalHistory, darfPayments])

  const saveOpeningLossDayTrade = useCallback(
    async (value) => {
      const ok = await persistOpeningLossDayTrade(value)
      if (ok) {
        toast.success('Prejuízo inicial (Day Trade) salvo.')
      } else {
        toast.error('Não foi possível salvar o prejuízo inicial.')
      }
    },
    [persistOpeningLossDayTrade, toast]
  )

  const saveOpeningLossSwingTrade = useCallback(
    async (value) => {
      const ok = await persistOpeningLossSwingTrade(value)
      if (ok) {
        toast.success('Prejuízo inicial (Swing) salvo.')
      } else {
        toast.error('Não foi possível salvar o prejuízo inicial.')
      }
    },
    [persistOpeningLossSwingTrade, toast]
  )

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
    fiscalSummary,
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
  }
}
