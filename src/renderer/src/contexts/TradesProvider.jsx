import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import PropTypes from 'prop-types'
import { useToast } from '../components/Toast'
import { logger } from '../utils'
import { TradesContext } from './tradesContext'
import { api } from '../services/apiClient'

/**
 * Fonte única de trades para Diário, Performance e IRPF.
 */
export default function TradesProvider({ children }) {
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  const [trades, setTrades] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const refreshTrades = useCallback(async ({ notifyOnError = true, showLoading = true } = {}) => {
    if (showLoading) setIsLoading(true)
    setError(null)
    try {
      const res = await api.getTrades()
      if (!res.success) {
        throw new Error(res.message || 'Falha ao carregar operações.')
      }
      const data = res.data || []
      setTrades(data)
      return data
    } catch (err) {
      const msg = err?.message || 'Erro desconhecido ao carregar operações.'
      logger.error('TradesProvider: erro ao carregar trades', err)
      setError(msg)
      if (notifyOnError) {
        toastRef.current?.error(`Erro ao carregar operações: ${msg}`, 7000)
      }
      return null
    } finally {
      if (showLoading) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshTrades({ notifyOnError: true, showLoading: true })
  }, [refreshTrades])

  const patchTrade = useCallback((id, partial) => {
    setTrades((prev) => prev.map((t) => (t.id === id ? { ...t, ...partial } : t)))
  }, [])

  const value = useMemo(
    () => ({
      trades,
      isLoading,
      error,
      refreshTrades,
      patchTrade
    }),
    [trades, isLoading, error, refreshTrades, patchTrade]
  )

  return <TradesContext.Provider value={value}>{children}</TradesContext.Provider>
}

TradesProvider.propTypes = {
  children: PropTypes.node.isRequired
}
