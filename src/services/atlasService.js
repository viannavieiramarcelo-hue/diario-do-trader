/**
 * ATLAS via Supabase Edge Functions (runtime web).
 */

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { mapAtlasInvokeError } from '../utils/atlasInvokeErrors'
import { fail, ok } from './serviceResponse'

async function invokeAtlasFunction(functionName, body) {
  assertSupabaseConfigured('ATLAS')

  const { data, error } = await supabase.functions.invoke(functionName, { body })

  if (error) {
    return fail(await mapAtlasInvokeError(error))
  }

  if (data && data.success === false) {
    return fail(data.message || 'Erro no ATLAS.', data.errors ?? null)
  }

  return ok(data?.data ?? null)
}

async function runAtlasAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    return await action()
  } catch (err) {
    return fail(err?.message || 'Erro inesperado no ATLAS.')
  }
}

export async function fetchAnalyzeTrade(narrativa) {
  if (typeof narrativa !== 'string' || !narrativa.trim()) {
    return fail('Narrativa vazia.')
  }

  return runAtlasAction(() => invokeAtlasFunction('atlas-analyze', { narrativa: narrativa.trim() }))
}

/**
 * @param {object} statsPayload
 * @param {{ windowLabel?: string, previousReports?: unknown[] }} [options]
 */
export async function fetchGenerateWeeklyReport(statsPayload, options = {}) {
  if (!statsPayload || typeof statsPayload !== 'object') {
    return fail('Payload de estatísticas inválido.')
  }

  const body = { statsPayload }
  if (typeof options.windowLabel === 'string' && options.windowLabel.trim()) {
    body.windowLabel = options.windowLabel.trim()
  }
  if (Array.isArray(options.previousReports) && options.previousReports.length > 0) {
    body.previousReports = options.previousReports
  }

  return runAtlasAction(() => invokeAtlasFunction('atlas-report', body))
}

export async function fetchAtlasChat({ message, history, contextData }) {
  if (typeof message !== 'string' || !message.trim()) {
    return fail('Mensagem vazia.')
  }

  return runAtlasAction(() =>
    invokeAtlasFunction('atlas-chat', {
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
      contextData: contextData && typeof contextData === 'object' ? contextData : {}
    })
  )
}

export async function fetchReviewTrade(tradePayload) {
  if (!tradePayload || typeof tradePayload !== 'object') {
    return fail('Payload do trade inválido.')
  }

  return runAtlasAction(() => invokeAtlasFunction('atlas-review-trade', { tradePayload }))
}

export const atlasService = {
  fetchAnalyzeTrade,
  fetchGenerateWeeklyReport,
  fetchAtlasChat,
  fetchReviewTrade
}
