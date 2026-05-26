/**
 * Cliente Supabase singleton para o frontend (Web / SaaS).
 *
 * Variáveis (Vite, prefixo VITE_):
 * - VITE_SUPABASE_URL
 * - VITE_SUPABASE_ANON_KEY
 *
 * Copie `.env.example` → `.env` e preencha com o projeto de desenvolvimento.
 */

import { createClient } from '@supabase/supabase-js'

const AUTH_STORAGE_KEY = 'dtt-supabase-auth'

function readEnvString(name) {
  const value = import.meta.env[name]
  if (typeof value !== 'string') return ''
  return value.trim()
}

function isValidSupabaseUrl(url) {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co')
  } catch {
    return false
  }
}

function isValidAnonKey(key) {
  return Boolean(key && key.length > 20 && key.startsWith('eyJ'))
}

const supabaseUrl = readEnvString('VITE_SUPABASE_URL')
const supabaseAnonKey = readEnvString('VITE_SUPABASE_ANON_KEY')

const urlValid = isValidSupabaseUrl(supabaseUrl)
const keyValid = isValidAnonKey(supabaseAnonKey)

/** true quando URL e anon key estão definidos e parecem válidos. */
export const isSupabaseConfigured = urlValid && keyValid

/**
 * Instruções contextuais quando Supabase não está configurado.
 */
export function getSupabaseConfigHelpMessage() {
  if (import.meta.env.PROD) {
    return (
      'Supabase não configurado neste deploy. No painel da Vercel (ou do seu host), ' +
      'adicione VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY em Environment Variables ' +
      'e faça um novo deploy — o Vite só lê essas variáveis na hora do build.'
    )
  }

  return (
    'Supabase não configurado. Copie .env.example para .env na raiz do projeto e defina ' +
    'VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (Dashboard Supabase → Project Settings → API).'
  )
}

/** Metadados públicos (sem expor a anon key). */
export const supabaseConfig = Object.freeze({
  url: urlValid ? supabaseUrl : null,
  configured: isSupabaseConfigured,
  authStorageKey: AUTH_STORAGE_KEY
})

if (import.meta.env.DEV) {
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn(
      '[supabase] VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY ausentes. ' +
        'Copie .env.example para .env e crie o projeto em https://supabase.com/dashboard'
    )
  } else if (!isSupabaseConfigured) {
    console.warn(
      '[supabase] Variáveis VITE_SUPABASE_* parecem inválidas. ' +
        'URL deve ser https://<ref>.supabase.co e a anon key um JWT (eyJ...).'
    )
  }
}

/**
 * Garante que o cliente está configurado antes de operações de auth/dados.
 * @param {string} [context]
 */
export function assertSupabaseConfigured(context = 'Supabase') {
  if (isSupabaseConfigured) return

  throw new Error(`${context} não configurado. ${getSupabaseConfigHelpMessage()}`)
}

/**
 * Mensagem amigável em PT-BR para erros de auth do Supabase.
 * @param {import('@supabase/supabase-js').AuthError | Error | null | undefined} error
 * @returns {string}
 */
export function formatSupabaseAuthError(error) {
  if (!error) return 'Ocorreu um erro inesperado. Tente novamente.'

  const message = typeof error.message === 'string' ? error.message : String(error)
  const normalized = message.toLowerCase()

  if (normalized.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.'
  }
  if (normalized.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.'
  }
  if (normalized.includes('user already registered')) {
    return 'Este e-mail já está cadastrado.'
  }
  if (normalized.includes('password should be at least')) {
    return 'A senha deve ter pelo menos 6 caracteres.'
  }
  if (normalized.includes('unable to validate email address')) {
    return 'Informe um endereço de e-mail válido.'
  }
  if (normalized.includes('signup is disabled')) {
    return 'Cadastro temporariamente indisponível.'
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.'
  }
  if (normalized.includes('network') || normalized.includes('fetch')) {
    return 'Falha de conexão. Verifique sua internet e tente novamente.'
  }

  return message || 'Ocorreu um erro inesperado. Tente novamente.'
}

function createSupabaseClient() {
  return createClient(
    isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co',
    isSupabaseConfigured ? supabaseAnonKey : 'placeholder-anon-key',
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storageKey: AUTH_STORAGE_KEY
      },
      global: {
        headers: {
          'X-Client-Info': 'diario-do-trader-web'
        }
      },
      db: {
        schema: 'public'
      }
    }
  )
}

const globalForSupabase = globalThis

/** Instância singleton reutilizada entre HMR reloads em dev. */
export const supabase = globalForSupabase.__dttSupabase ?? createSupabaseClient()

if (import.meta.env.DEV) {
  globalForSupabase.__dttSupabase = supabase
}
