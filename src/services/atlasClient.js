/**
 * Facade ATLAS via Supabase Edge Functions.
 */

import {
  fetchAnalyzeTrade,
  fetchAtlasChat,
  fetchGenerateWeeklyReport,
  fetchReviewTrade,
  fetchTranscribeAudio
} from './atlasService.js'

export const atlasClient = {
  analyzeTrade: (narrativa) => fetchAnalyzeTrade(narrativa),
  generateWeeklyReport: (statsPayload, options) =>
    fetchGenerateWeeklyReport(statsPayload, options),
  chat: (payload) => fetchAtlasChat(payload),
  reviewTrade: (tradePayload) => fetchReviewTrade(tradePayload),
  transcribeAudio: (payload) => fetchTranscribeAudio(payload)
}
