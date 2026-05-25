import { useCallback, useEffect, useState } from 'react'

import { getAllPregaoFiscal } from '../services/pregaoFiscalClient'
import { logger } from '../utils'
import { mapMutationToPregaoRow, rowsToPregaoMap } from '../utils/pregaoFiscalUi'

/**
 * Mapa de pregão fiscal por date_key para o Diário.
 */
export function usePregaoFiscalMap(trades, { refreshTrades } = {}) {
  const [pregaoFiscalByDate, setPregaoFiscalByDate] = useState({})

  const reloadPregaoFiscal = useCallback(async () => {
    try {
      const res = await getAllPregaoFiscal()
      if (!res?.success || !Array.isArray(res.data)) return
      setPregaoFiscalByDate(rowsToPregaoMap(res.data))
    } catch (err) {
      logger.warn('usePregaoFiscalMap: falha ao carregar pregão fiscal', err)
    }
  }, [])

  useEffect(() => {
    if (!trades.length) {
      setPregaoFiscalByDate({})
      return
    }
    void reloadPregaoFiscal()
  }, [trades, reloadPregaoFiscal])

  const handlePregaoFiscalUpdated = useCallback(
    async (saved) => {
      const row = mapMutationToPregaoRow(saved)
      if (row) {
        setPregaoFiscalByDate((prev) => ({ ...prev, [row.date_key]: row }))
      }
      await reloadPregaoFiscal()
      await refreshTrades?.({ notifyOnError: true, showLoading: false })
    },
    [reloadPregaoFiscal, refreshTrades]
  )

  return {
    pregaoFiscalByDate,
    reloadPregaoFiscal,
    handlePregaoFiscalUpdated
  }
}
