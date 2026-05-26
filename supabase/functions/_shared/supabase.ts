import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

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

export type GeminiKeyResolution = {
  apiKey: string
  isPlatformKey: boolean
}

export async function resolveGeminiApiKey(
  _supabase: SupabaseClient,
  userId: string
): Promise<GeminiKeyResolution> {
  const serviceClient = createServiceClient()
  const { data, error } = await serviceClient.rpc('get_user_gemini_api_key_for_service', {
    p_user_id: userId
  })

  if (error) {
    throw new Error(error.message || 'Falha ao ler chave Gemini do usuário.')
  }

  const userKey = typeof data === 'string' ? data.trim() : ''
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
