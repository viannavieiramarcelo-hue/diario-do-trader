import { useCallback } from 'react'

import { atlasClient } from '../services/atlasClient'
import { sanitizeStatsPayloadForAtlas } from '../utils/atlasPayload'

/**
 * Ações ATLAS — Electron (IPC) ou Supabase Edge Functions (web via atlasClient).
 */
export function useAtlas() {
  const analyzeTrade = useCallback(
    (narrativa) => atlasClient.analyzeTrade(narrativa),
    []
  )

  const generateWeeklyReport = useCallback((statsPayload) => {
    return atlasClient.generateWeeklyReport(sanitizeStatsPayloadForAtlas(statsPayload))
  }, [])

  const chat = useCallback(({ message, history, contextData }) => {
    return atlasClient.chat({
      message,
      history,
      contextData: sanitizeStatsPayloadForAtlas(contextData)
    })
  }, [])

  return {
    analyzeTrade,
    generateWeeklyReport,
    chat
  }
}
