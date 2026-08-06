import { useCallback, useEffect, useState } from 'react'

import { getAllDayDebriefs } from '../services/dayDebriefClient'
import { logger } from '../utils'

function rowsToMap(rows) {
  const map = {}
  for (const row of rows || []) {
    if (!row?.date_key) continue
    map[row.date_key] = {
      date_key: row.date_key,
      nota_dia: row.nota_dia || null,
      updated_at: row.updated_at ?? null
    }
  }
  return map
}

/**
 * Mapa de debrief do dia por date_key para o Diário.
 */
export function useDayDebriefMap(trades) {
  const [dayDebriefByDate, setDayDebriefByDate] = useState({})

  const reloadDayDebriefs = useCallback(async () => {
    try {
      const res = await getAllDayDebriefs()
      if (!res?.success || !Array.isArray(res.data)) return
      setDayDebriefByDate(rowsToMap(res.data))
    } catch (err) {
      logger.warn('useDayDebriefMap: falha ao carregar debriefs', err)
    }
  }, [])

  useEffect(() => {
    if (!trades.length) {
      setDayDebriefByDate({})
      return
    }
    void reloadDayDebriefs()
  }, [trades, reloadDayDebriefs])

  const handleDayDebriefUpdated = useCallback(async (saved) => {
    if (saved?.dateKey) {
      setDayDebriefByDate((prev) => {
        const next = { ...prev }
        if (!saved.notaDia) {
          delete next[saved.dateKey]
        } else {
          next[saved.dateKey] = {
            date_key: saved.dateKey,
            nota_dia: saved.notaDia,
            updated_at: saved.updated_at ?? null
          }
        }
        return next
      })
    }
    await reloadDayDebriefs()
  }, [reloadDayDebriefs])

  return {
    dayDebriefByDate,
    reloadDayDebriefs,
    handleDayDebriefUpdated
  }
}
