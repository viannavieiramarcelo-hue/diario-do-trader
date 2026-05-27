import { useState, useEffect, useMemo, useRef } from 'react'

import { calculateRMultiple } from '../utils/math/index'
import { computeStatsData } from '../utils/stats/computeStatsData'
import { filterTradesByDate } from '../utils/stats/filterTradesByDate'
import { buildTradesSignature } from '../utils/stats/tradesSignature'
import StatsWorker from '../workers/statsWorker?worker'

/** Acima deste volume, métricas rodam em Web Worker para não bloquear a UI. */
const WORKER_THRESHOLD = 150

function attachRuntimeHelpers(stats) {
  if (!stats) return stats
  return {
    ...stats,
    calculateRMultipleForTrade: calculateRMultiple
  }
}

function canUseStatsWorker() {
  return typeof Worker !== 'undefined'
}

/**
 * Hook para calcular todas as métricas estatísticas.
 * Memoiza por janela de trades; listas grandes usam Web Worker.
 */
export function useStatsData(trades = [], dateFilter, initialCapital = 0) {
  const dateFilterKey = useMemo(() => JSON.stringify(dateFilter ?? null), [dateFilter])

  const stableDateFilter = useMemo(
    () => dateFilter,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateFilterKey]
  )

  const filteredTrades = useMemo(
    () => filterTradesByDate(trades, stableDateFilter),
    [trades, stableDateFilter]
  )

  const tradesSignature = useMemo(
    () => buildTradesSignature(filteredTrades),
    [filteredTrades]
  )

  const useWorker = canUseStatsWorker() && filteredTrades.length >= WORKER_THRESHOLD

  const syncStats = useMemo(() => {
    if (useWorker) return null
    return attachRuntimeHelpers(computeStatsData(filteredTrades, initialCapital))
  }, [filteredTrades, initialCapital, useWorker])

  const [asyncStats, setAsyncStats] = useState(null)
  const [isWorkerLoading, setIsWorkerLoading] = useState(useWorker)
  const workerRef = useRef(null)

  useEffect(() => {
    if (!useWorker) {
      setAsyncStats(null)
      setIsWorkerLoading(false)
      return
    }

    setIsWorkerLoading(true)

    const worker = new StatsWorker()
    workerRef.current = worker
    let cancelled = false

    worker.onmessage = (event) => {
      if (cancelled) return
      setAsyncStats(attachRuntimeHelpers(event.data))
      setIsWorkerLoading(false)
    }

    worker.onerror = () => {
      if (cancelled) return
      setAsyncStats(
        attachRuntimeHelpers(computeStatsData(filteredTrades, initialCapital))
      )
      setIsWorkerLoading(false)
    }

    worker.postMessage({ trades: filteredTrades, initialCapital })

    return () => {
      cancelled = true
      worker.terminate()
      workerRef.current = null
    }
  }, [filteredTrades, initialCapital, useWorker, tradesSignature])

  const stats = useWorker ? asyncStats : syncStats
  const isLoading = useWorker ? isWorkerLoading : false

  return { stats, isLoading }
}
