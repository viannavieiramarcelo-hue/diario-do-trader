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

/**
 * Transcreve áudio (BYOK Gemini multimodal) via Edge Function atlas-transcribe.
 * @param {{ audioBase64: string, mimeType: string }} payload
 */
export async function fetchTranscribeAudio(payload) {
  if (!payload || typeof payload !== 'object') {
    return fail('Payload de áudio inválido.')
  }
  if (typeof payload.audioBase64 !== 'string' || !payload.audioBase64.trim()) {
    return fail('Áudio vazio.')
  }
  if (typeof payload.mimeType !== 'string' || !payload.mimeType.trim()) {
    return fail('Tipo de áudio inválido.')
  }

  return runAtlasAction(() =>
    invokeAtlasFunction('atlas-transcribe', {
      audioBase64: payload.audioBase64.trim(),
      mimeType: payload.mimeType.trim()
    })
  )
}

export const atlasService = {
  fetchAnalyzeTrade,
  fetchGenerateWeeklyReport,
  fetchAtlasChat,
  fetchReviewTrade,
  fetchTranscribeAudio
}
