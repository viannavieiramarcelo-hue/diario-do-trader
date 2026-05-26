import { useCallback, useEffect, useState } from 'react'

import { getDarfPaymentsByYear, saveDarfPayment } from '../services/fiscalClient'

/**
 * Pagamentos DARF persistidos por ano (TaxesPage).
 */
export function useDarfPayments(selectedYear) {
  const [payments, setPayments] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const reload = useCallback(async () => {
    setLoadError(null)

    try {
      const res = await getDarfPaymentsByYear(selectedYear)
      if (res?.success) {
        setPayments(res.data || [])
      } else {
        setLoadError(res?.message || 'Falha ao carregar pagamentos DARF.')
      }
    } catch (err) {
      setLoadError(err?.message || 'Falha ao carregar pagamentos DARF.')
    } finally {
      setLoaded(true)
    }
  }, [selectedYear])

  useEffect(() => {
    setLoaded(false)
    void reload()
  }, [reload])

  const savePayment = useCallback(
    async (payload) => {
      const res = await saveDarfPayment(payload)
      if (res?.success !== true) return false
      await reload()
      return true
    },
    [reload]
  )

  return {
    payments,
    loaded,
    loadError,
    reload,
    savePayment
  }
}
