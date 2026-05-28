/**
 * Chave Gemini BYOK — write-only via RPC (vault criptografado no Postgres).
 */

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './serviceResponse'

/** Chave legada bloqueada em user_preferences (antes do vault BYOK). */
export const ATLAS_GEMINI_KEY_PREF = 'gemini_api_key'

async function runAtlasCredentialsAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    assertSupabaseConfigured('Chave ATLAS')
    const data = await action()
    return ok(data)
  } catch (err) {
    return fail(err?.message || 'Erro inesperado ao processar chave ATLAS.')
  }
}

export async function hasGeminiApiKey() {
  return runAtlasCredentialsAction(async () => {
    const { data, error } = await supabase.rpc('has_my_gemini_api_key')

    if (error) {
      throw new Error(error.message || 'Falha ao verificar chave Gemini.')
    }

    return Boolean(data)
  })
}

export async function setGeminiApiKey(apiKey) {
  return runAtlasCredentialsAction(async () => {
    const trimmed = typeof apiKey === 'string' ? apiKey.trim() : ''
    if (!trimmed) {
      throw new Error('Informe a API Key do Gemini.')
    }

    const { error } = await supabase.rpc('set_my_gemini_api_key', {
      p_api_key: trimmed
    })

    if (error) {
      throw new Error(error.message || 'Falha ao salvar chave Gemini.')
    }

    return { configured: true }
  })
}

export async function clearGeminiApiKey() {
  return runAtlasCredentialsAction(async () => {
    const { error } = await supabase.rpc('clear_my_gemini_api_key')

    if (error) {
      throw new Error(error.message || 'Falha ao remover chave Gemini.')
    }

    return { configured: false }
  })
}

/** Chave legada bloqueada no KV user_preferences. */
export const BLOCKED_PREFERENCE_KEYS = Object.freeze([ATLAS_GEMINI_KEY_PREF])

export function isBlockedPreferenceKey(key) {
  return BLOCKED_PREFERENCE_KEYS.includes(key)
}

export const atlasCredentialsService = {
  hasGeminiApiKey,
  setGeminiApiKey,
  clearGeminiApiKey
}
