/**
 * Preferências e perfil via Supabase (runtime web).
 * KV em user_preferences; metadados SaaS em profiles.
 */

import { DEFAULT_PREFERENCES } from './defaultPreferences.js'
import { hasGeminiApiKey, isBlockedPreferenceKey } from './atlasCredentialsService.js'
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './ipcResponse'

const PREFERENCE_KEY_PATTERN = /^[a-z0-9_]+$/i

function validatePreferenceKey(key) {
  if (typeof key !== 'string' || key.length === 0 || key.length > 80) {
    throw new Error('Chave de preferência inválida.')
  }
  if (!PREFERENCE_KEY_PATTERN.test(key)) {
    throw new Error('Chave de preferência inválida.')
  }
}

function mergeWithDefaults(rows) {
  const preferences = { ...DEFAULT_PREFERENCES }

  for (const row of rows ?? []) {
    if (!row?.key) continue
    if (isBlockedPreferenceKey(row.key)) continue
    preferences[row.key] = row.value ?? DEFAULT_PREFERENCES[row.key] ?? null
  }

  return preferences
}

async function attachGeminiKeyStatus(preferences) {
  const statusRes = await hasGeminiApiKey()
  return {
    ...preferences,
    has_gemini_api_key: statusRes?.success ? Boolean(statusRes.data) : false
  }
}

async function requireUserId() {
  assertSupabaseConfigured('Configurações')

  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  return user.id
}

async function ensureProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, plan, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Falha ao carregar perfil.')
  }

  if (data) return data

  const {
    data: { user }
  } = await supabase.auth.getUser()

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert({ id: userId, email: user?.email ?? null })
    .select('id, email, full_name, plan, created_at, updated_at')
    .single()

  if (insertError) {
    throw new Error(insertError.message || 'Falha ao criar perfil.')
  }

  return created
}

function mapSupabaseError(error, fallback) {
  if (!error) return fallback
  return error.message || fallback
}

async function runSettingsAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    const data = await action()
    return ok(data)
  } catch (err) {
    return fail(err?.message || 'Erro inesperado ao processar configurações.')
  }
}

export async function getProfile() {
  return runSettingsAction(async () => {
    const userId = await requireUserId()
    return ensureProfile(userId)
  })
}

export async function get(key) {
  return runSettingsAction(async () => {
    validatePreferenceKey(key)
    if (isBlockedPreferenceKey(key)) {
      throw new Error('Chave Gemini deve ser gerenciada em Configurações → ATLAS.')
    }
    const userId = await requireUserId()

    const { data, error } = await supabase
      .from('user_preferences')
      .select('value')
      .eq('user_id', userId)
      .eq('key', key)
      .maybeSingle()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar preferência.'))
    }

    if (data && 'value' in data) {
      return data.value
    }

    return DEFAULT_PREFERENCES[key] ?? null
  })
}

export async function set(key, value) {
  return runSettingsAction(async () => {
    validatePreferenceKey(key)
    if (isBlockedPreferenceKey(key)) {
      throw new Error('Use a seção ATLAS em Configurações para salvar a chave Gemini.')
    }
    const userId = await requireUserId()
    await ensureProfile(userId)

    const { error } = await supabase.from('user_preferences').upsert(
      {
        user_id: userId,
        key,
        value
      },
      { onConflict: 'user_id,key' }
    )

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao salvar preferência.'))
    }

    return { key, value }
  })
}

export async function getAll() {
  return runSettingsAction(async () => {
    const userId = await requireUserId()
    await ensureProfile(userId)

    const { data, error } = await supabase
      .from('user_preferences')
      .select('key, value')
      .eq('user_id', userId)

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar preferências.'))
    }

    const merged = mergeWithDefaults(data)
    return attachGeminiKeyStatus(merged)
  })
}

export async function reset() {
  return runSettingsAction(async () => {
    const userId = await requireUserId()

    const { error } = await supabase.from('user_preferences').delete().eq('user_id', userId)

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao resetar preferências.'))
    }

    return { message: 'Preferências resetadas' }
  })
}

export const settingsService = {
  getProfile,
  get,
  set,
  getAll,
  reset
}
