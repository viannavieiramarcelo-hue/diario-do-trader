import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

import { ATLAS_GEMINI_KEY_PREF } from './atlas/constants.ts'

function requireEnv(name: string): string {
  const value = Deno.env.get(name)?.trim()
  if (!value) {
    throw new Error(`Variável ${name} não configurada no ambiente Supabase.`)
  }
  return value
}

export function createUserClient(authHeader: string | null): SupabaseClient {
  if (!authHeader) {
    throw new Error('Não autenticado.')
  }

  return createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: authHeader } }
  })
}

export function createServiceClient(): SupabaseClient {
  return createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })
}

export async function requireUserId(supabase: SupabaseClient): Promise<string> {
  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  return user.id
}

function readPreferenceString(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (value && typeof value === 'object' && 'value' in value && typeof (value as { value: unknown }).value === 'string') {
    return ((value as { value: string }).value || '').trim()
  }
  return ''
}

export type GeminiKeyResolution = {
  apiKey: string
  isPlatformKey: boolean
}

export async function resolveGeminiApiKey(
  supabase: SupabaseClient,
  userId: string
): Promise<GeminiKeyResolution> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('value')
    .eq('user_id', userId)
    .eq('key', ATLAS_GEMINI_KEY_PREF)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Falha ao ler preferências.')
  }

  const userKey = readPreferenceString(data?.value)
  if (userKey) {
    return { apiKey: userKey, isPlatformKey: false }
  }

  const platformKey = Deno.env.get('GEMINI_API_KEY')?.trim() ?? ''
  if (platformKey) {
    return { apiKey: platformKey, isPlatformKey: true }
  }

  throw new Error(
    'API Key do Gemini não configurada. Adicione em Configurações ou configure GEMINI_API_KEY no projeto Supabase.'
  )
}
