import { logEdgeEvent } from './logger.ts'

/** Origens permitidas por padrão (Vite dev + preview local). */
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:4173'
]

const CORS_ALLOW_HEADERS = 'authorization, x-client-info, apikey, content-type'
const CORS_ALLOW_METHODS = 'POST, OPTIONS'

function stripWrappingQuotes(value: string): string {
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}

/** Normaliza origem para comparação (sem path, sem barra final). */
export function normalizeOrigin(value: string): string | null {
  const raw = stripWrappingQuotes(value)
  if (!raw) return null

  try {
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    const url = new URL(withProtocol)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return `${url.protocol}//${url.host}`
  } catch {
    return null
  }
}

function parseAllowedOrigins(): string[] {
  const env = Deno.env.get('CORS_ALLOWED_ORIGINS')?.trim()
  const normalizedDefaults = DEFAULT_ALLOWED_ORIGINS.map(normalizeOrigin).filter(
    (origin): origin is string => Boolean(origin)
  )

  if (!env) return normalizedDefaults

  const fromEnv = env
    .split(',')
    .map((origin) => normalizeOrigin(origin))
    .filter((origin): origin is string => Boolean(origin))

  return [...new Set([...normalizedDefaults, ...fromEnv])]
}

function isOriginAllowed(origin: string, allowedOrigins: string[]): boolean {
  const normalized = normalizeOrigin(origin)
  if (!normalized) return false
  return allowedOrigins.includes(normalized)
}

/**
 * Headers CORS para a requisição atual.
 * Reflete a origem somente quando está na allowlist (sem wildcard *).
 */
export function resolveCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin')
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': CORS_ALLOW_HEADERS,
    'Access-Control-Allow-Methods': CORS_ALLOW_METHODS,
    Vary: 'Origin'
  }

  if (origin && isOriginAllowed(origin, parseAllowedOrigins())) {
    headers['Access-Control-Allow-Origin'] = origin
  }

  return headers
}

/** Responde preflight OPTIONS ou retorna null para seguir o handler. */
export function handleCors(req: Request): Response | null {
  if (req.method !== 'OPTIONS') return null

  const origin = req.headers.get('Origin')
  const headers = resolveCorsHeaders(req)

  if (origin && !headers['Access-Control-Allow-Origin']) {
    logEdgeEvent('warn', 'cors.preflight_rejected', {
      origin,
      normalized_origin: normalizeOrigin(origin),
      allowed_count: parseAllowedOrigins().length
    })
    return new Response('Forbidden', { status: 403 })
  }

  return new Response(null, { status: 204, headers })
}
