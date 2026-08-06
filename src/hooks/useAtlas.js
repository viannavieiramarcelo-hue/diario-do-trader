import { useCallback } from 'react'

import { atlasClient } from '../services/atlasClient'
import { sanitizeStatsPayloadForAtlas } from '../utils/atlasPayload'

/**
 * Ações ATLAS via Supabase Edge Functions (atlasClient).
 */
export function useAtlas() {
  const analyzeTrade = useCallback((narrativa) => atlasClient.analyzeTrade(narrativa), [])

  const generateWeeklyReport = useCallback((statsPayload, options = {}) => {
    return atlasClient.generateWeeklyReport(sanitizeStatsPayloadForAtlas(statsPayload), {
      windowLabel: options.windowLabel,
      previousReports: options.previousReports
    })
  }, [])

  const chat = useCallback(({ message, history, contextData }) => {
    return atlasClient.chat({
      message,
      history,
      contextData: sanitizeStatsPayloadForAtlas(contextData)
    })
  }, [])

  const reviewTrade = useCallback((tradePayload) => atlasClient.reviewTrade(tradePayload), [])

  const transcribeAudio = useCallback((payload) => atlasClient.transcribeAudio(payload), [])

  return {
    analyzeTrade,
    generateWeeklyReport,
    chat,
    reviewTrade,
    transcribeAudio
  }
}
