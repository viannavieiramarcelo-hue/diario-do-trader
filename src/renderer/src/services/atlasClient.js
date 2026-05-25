/**
 * Facade ATLAS — Electron (IPC + chave local) ou Supabase Edge Functions (web).
 */

import { electronAdapter } from './electronAdapter.js'
import { isWebRuntime } from './runtime.js'
import {
  fetchAnalyzeTrade,
  fetchAtlasChat,
  fetchGenerateWeeklyReport
} from './atlasService.js'

function resolveAtlasApi() {
  if (isWebRuntime()) {
    return {
      analyzeTrade: (narrativa) => fetchAnalyzeTrade(narrativa),
      generateWeeklyReport: (statsPayload) => fetchGenerateWeeklyReport(statsPayload),
      chat: (payload) => fetchAtlasChat(payload)
    }
  }

  return {
    analyzeTrade: (...args) => electronAdapter.atlas.analyzeTrade(...args),
    generateWeeklyReport: (...args) => electronAdapter.atlas.generateWeeklyReport(...args),
    chat: (...args) => electronAdapter.atlas.chat(...args)
  }
}

export const atlasClient = resolveAtlasApi()
