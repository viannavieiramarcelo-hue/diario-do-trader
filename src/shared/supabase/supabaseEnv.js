/** Validação compartilhada de VITE_SUPABASE_* (runtime + gate de build). */

const PLACEHOLDER_URL_MARKERS = [
  'seu-project-ref',
  'placeholder.supabase.co',
  'example.supabase.co'
]

const PLACEHOLDER_ANON_KEY_EXACT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'

/** @param {unknown} value */
export function readSupabaseEnvValue(value) {
  if (typeof value !== 'string') return ''
  return value.trim()
}

/** @param {unknown} url */
export function isPlaceholderSupabaseUrl(url) {
  const normalized = readSupabaseEnvValue(url).toLowerCase()
  if (!normalized) return true
  return PLACEHOLDER_URL_MARKERS.some((marker) => normalized.includes(marker))
}

/** @param {unknown} url */
export function isValidSupabaseUrl(url) {
  const normalized = readSupabaseEnvValue(url)
  if (!normalized || isPlaceholderSupabaseUrl(normalized)) return false

  try {
    const parsed = new URL(normalized)
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co')
  } catch {
    return false
  }
}

/** @param {unknown} key */
export function isPlaceholderAnonKey(key) {
  const normalized = readSupabaseEnvValue(key)
  if (!normalized) return true
  if (normalized.includes('...')) return true
  if (normalized === PLACEHOLDER_ANON_KEY_EXACT) return true
  return /placeholder|example|sua-chave|changeme/i.test(normalized)
}

/** @param {unknown} key */
export function isValidAnonKey(key) {
  const normalized = readSupabaseEnvValue(key)
  if (!normalized || isPlaceholderAnonKey(normalized)) return false
  return normalized.startsWith('eyJ') && normalized.length >= 80
}

/**
 * @param {{ url?: unknown, anonKey?: unknown }} env
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validateSupabaseBuildEnv({ url, anonKey }) {
  const errors = []
  const urlValue = readSupabaseEnvValue(url)
  const keyValue = readSupabaseEnvValue(anonKey)

  if (!urlValue) {
    errors.push('VITE_SUPABASE_URL ausente.')
  } else if (!isValidSupabaseUrl(urlValue)) {
    if (isPlaceholderSupabaseUrl(urlValue)) {
      errors.push(
        'VITE_SUPABASE_URL ainda é placeholder (.env.example). Use https://<ref>.supabase.co.'
      )
    } else {
      errors.push('VITE_SUPABASE_URL inválida (esperado https://<ref>.supabase.co).')
    }
  }

  if (!keyValue) {
    errors.push('VITE_SUPABASE_ANON_KEY ausente.')
  } else if (!isValidAnonKey(keyValue)) {
    if (isPlaceholderAnonKey(keyValue)) {
      errors.push(
        'VITE_SUPABASE_ANON_KEY ainda é placeholder. Use a anon key do Dashboard Supabase → API.'
      )
    } else {
      errors.push('VITE_SUPABASE_ANON_KEY inválida (esperado JWT eyJ... com 80+ caracteres).')
    }
  }

  return { ok: errors.length === 0, errors }
}

/**
 * Falha o build de produção quando Supabase não está configurado de verdade.
 * @param {{ url?: unknown, anonKey?: unknown }} env
 */
export function assertSupabaseBuildEnv(env) {
  const result = validateSupabaseBuildEnv(env)
  if (result.ok) return

  const lines = [
    '[build] Build de produção bloqueado: variáveis Supabase inválidas ou ausentes.',
    ...result.errors.map((error) => `  - ${error}`),
    'Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env (local) ou no painel do host (Vercel → Environment Variables) e refaça o build.'
  ]

  throw new Error(lines.join('\n'))
}
