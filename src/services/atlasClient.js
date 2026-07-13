/**
 * Facade ATLAS via Supabase Edge Functions.
 */

import {
  fetchAnalyzeTrade,
  fetchAtlasChat,
  fetchGenerateWeeklyReport,
  fetchReviewTrade
} from './atlasService.js'

export const atlasClient = {
  analyzeTrade: (narrativa) => fetchAnalyzeTrade(narrativa),
  generateWeeklyReport: (statsPayload) => fetchGenerateWeeklyReport(statsPayload),
  chat: (payload) => fetchAtlasChat(payload),
  reviewTrade: (tradePayload) => fetchReviewTrade(tradePayload)
}
