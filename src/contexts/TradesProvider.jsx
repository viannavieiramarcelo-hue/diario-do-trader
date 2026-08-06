import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import PropTypes from 'prop-types'

import { useToast } from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import { logger } from '../utils'
import {
  addTrade as addTradeRequest,
  deleteTrade as deleteTradeRequest,
  deleteTrades as deleteTradesRequest,
  getTrades as getTradesRequest,
  getTradeById as getTradeByIdRequest,
  patchTradeQualitative as patchTradeQualitativeRequest,
  toggleFavorite as toggleFavoriteRequest,
  updateTrade as updateTradeRequest
} from '../services/tradesClient'
import { TradesContext } from './tradesContext'

function mergeTradeIntoList(prev, trade) {
  if (!trade?.id) return prev

  const next = prev.filter((t) => t.id !== trade.id)
  next.push(trade)
  next.sort((a, b) => (b.datetime_entrada || '').localeCompare(a.datetime_entrada || ''))
  return next
}

function unwrapResponse(res, fallbackMessage) {
  if (!res?.success) {
    const error = new Error(res?.message || fallbackMessage)
    if (res?.errors) error.errors = res.errors
    throw error
  }
  return res.data
}

/**
 * Fonte única de trades para Diário, Performance e IRPF.
 */
export default function TradesProvider({ children }) {
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  const { requiresAuth, isAuthenticated, isLoading: isAuthLoading } = useAuth()

  const [trades, setTrades] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const canLoadTrades = !requiresAuth || (isAuthenticated && !isAuthLoading)

  const refreshTrades = useCallback(
    async ({ notifyOnError = true, showLoading = true } = {}) => {
      if (!canLoadTrades) {
        if (showLoading) setIsLoading(false)
        return null
      }

      if (showLoading) setIsLoading(true)
      setError(null)

      try {
        const data = unwrapResponse(await getTradesRequest(), 'Falha ao carregar operações.')
        const list = data || []
        setTrades(list)
        return list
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
    },
    [canLoadTrades]
  )

  useEffect(() => {
    if (!canLoadTrades) {
      setTrades([])
      setIsLoading(isAuthLoading)
      setError(null)
      return
    }

    void refreshTrades({ notifyOnError: true, showLoading: true })
  }, [canLoadTrades, isAuthLoading, refreshTrades])

  const patchTrade = useCallback((id, partial) => {
    setTrades((prev) => prev.map((t) => (t.id === id ? { ...t, ...partial } : t)))
  }, [])

  const addTrade = useCallback(async (tradeData) => {
    try {
      const trade = unwrapResponse(await addTradeRequest(tradeData), 'Falha ao criar operação.')
      setTrades((prev) => mergeTradeIntoList(prev, trade))
      return { success: true, data: trade, message: null }
    } catch (err) {
      logger.error('TradesProvider: erro ao criar trade', err)
      return {
        success: false,
        data: null,
        message: err?.message || 'Falha ao criar operação.',
        errors: err?.errors
      }
    }
  }, [])

  const updateTrade = useCallback(async (tradeData) => {
    try {
      const trade = unwrapResponse(
        await updateTradeRequest(tradeData),
        'Falha ao atualizar operação.'
      )
      setTrades((prev) => mergeTradeIntoList(prev, trade))
      return { success: true, data: trade, message: null }
    } catch (err) {
      logger.error('TradesProvider: erro ao atualizar trade', err)
      return {
        success: false,
        data: null,
        message: err?.message || 'Falha ao atualizar operação.',
        errors: err?.errors
      }
    }
  }, [])

  const deleteTrade = useCallback(async (tradeId) => {
    try {
      const data = unwrapResponse(await deleteTradeRequest(tradeId), 'Falha ao excluir operação.')
      setTrades((prev) => prev.filter((t) => t.id !== tradeId))
      return { success: true, data, message: null }
    } catch (err) {
      logger.error('TradesProvider: erro ao excluir trade', err)
      return {
        success: false,
        data: null,
        message: err?.message || 'Falha ao excluir operação.'
      }
    }
  }, [])

  const deleteTrades = useCallback(async (tradeIds) => {
    try {
      const data = unwrapResponse(
        await deleteTradesRequest(tradeIds),
        'Falha ao excluir operações.'
      )
      const deleted = new Set(data?.deletedIds ?? tradeIds)
      setTrades((prev) => prev.filter((t) => !deleted.has(t.id)))
      return { success: true, data, message: null }
    } catch (err) {
      logger.error('TradesProvider: erro ao excluir trades em lote', err)
      return {
        success: false,
        data: null,
        message: err?.message || 'Falha ao excluir operações.'
      }
    }
  }, [])

  const toggleFavorite = useCallback(
    async (id, isFavorite) => {
      const previous = trades.find((t) => t.id === id)?.is_favorite
      patchTrade(id, { is_favorite: isFavorite })

      try {
        const data = unwrapResponse(
          await toggleFavoriteRequest(id, isFavorite),
          'Falha ao atualizar favorito.'
        )
        patchTrade(id, { is_favorite: data?.isFavorite ?? isFavorite })
        return { success: true, data, message: null }
      } catch (err) {
        patchTrade(id, { is_favorite: previous })
        logger.error('TradesProvider: erro ao favoritar trade', err)
        return {
          success: false,
          data: null,
          message: err?.message || 'Falha ao atualizar favorito.'
        }
      }
    },
    [patchTrade, trades]
  )

  /**
   * Patch do sinal comportamental (setup / contexto / emoção / plano).
   * Atualiza o estado local só com os campos retornados — não recarrega o trade inteiro.
   */
  const patchTradeQualitative = useCallback(
    async (tradeId, partial) => {
      try {
        const data = unwrapResponse(
          await patchTradeQualitativeRequest(tradeId, partial),
          'Falha ao atualizar categorização.'
        )
        const { id, ...fields } = data || {}
        if (id != null) {
          patchTrade(id, fields)
        }
        return { success: true, data, message: null }
      } catch (err) {
        logger.error('TradesProvider: erro ao patch qualitativo', err)
        return {
          success: false,
          data: null,
          message: err?.message || 'Falha ao atualizar categorização.',
          errors: err?.errors
        }
      }
    },
    [patchTrade]
  )

  const loadTradeDetail = useCallback(async (tradeId) => {
    try {
      const trade = unwrapResponse(
        await getTradeByIdRequest(tradeId),
        'Falha ao carregar detalhes da operação.'
      )
      setTrades((prev) => mergeTradeIntoList(prev, trade))
      return { success: true, data: trade, message: null }
    } catch (err) {
      logger.error('TradesProvider: erro ao carregar detalhe do trade', err)
      return {
        success: false,
        data: null,
        message: err?.message || 'Falha ao carregar detalhes da operação.'
      }
    }
  }, [])

  const value = useMemo(
    () => ({
      trades,
      isLoading: isLoading || (requiresAuth && isAuthLoading),
      error,
      refreshTrades,
      patchTrade,
      loadTradeDetail,
      addTrade,
      updateTrade,
      deleteTrade,
      deleteTrades,
      toggleFavorite,
      patchTradeQualitative
    }),
    [
      trades,
      isLoading,
      requiresAuth,
      isAuthLoading,
      error,
      refreshTrades,
      patchTrade,
      loadTradeDetail,
      addTrade,
      updateTrade,
      deleteTrade,
      deleteTrades,
      toggleFavorite,
      patchTradeQualitative
    ]
  )

  return <TradesContext.Provider value={value}>{children}</TradesContext.Provider>
}

TradesProvider.propTypes = {
  children: PropTypes.node.isRequired
}
