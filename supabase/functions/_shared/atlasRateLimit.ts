import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

export type AtlasAction = 'analyze' | 'chat' | 'report'

export type AtlasQuotaSnapshot = {
  allowed: boolean
  limit: number
  used: number
  remaining: number
  plan: string
  usage_date?: string
}

export class AtlasRateLimitError extends Error {
  readonly quota: AtlasQuotaSnapshot
  readonly code = 'ATLAS_RATE_LIMIT'

  constructor(quota: AtlasQuotaSnapshot) {
    super(buildAtlasRateLimitMessage(quota))
    this.name = 'AtlasRateLimitError'
    this.quota = quota
  }
}

function parseQuotaSnapshot(value: unknown): AtlasQuotaSnapshot {
  const row = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}

  return {
    allowed: row.allowed === true,
    limit: typeof row.limit === 'number' ? row.limit : 0,
    used: typeof row.used === 'number' ? row.used : 0,
    remaining: typeof row.remaining === 'number' ? row.remaining : 0,
    plan: typeof row.plan === 'string' ? row.plan : 'free',
    usage_date: typeof row.usage_date === 'string' ? row.usage_date : undefined
  }
}

export function buildAtlasRateLimitMessage(quota: AtlasQuotaSnapshot): string {
  const planLabel = quota.plan === 'pro' ? 'Pro' : 'Free'
  return (
    `Limite diário do ATLAS atingido (${quota.used}/${quota.limit} no plano ${planLabel}). ` +
    'Renova amanhã (horário de Brasília).'
  )
}

/**
 * Consome cota diária quando a chamada usa a chave Gemini da plataforma.
 * Chamadas com chave própria do usuário não consomem cota SaaS.
 */
export async function consumeAtlasQuotaIfPlatformKey(
  supabase: SupabaseClient,
  action: AtlasAction,
  isPlatformKey: boolean
): Promise<AtlasQuotaSnapshot | null> {
  if (!isPlatformKey) return null

  const { data, error } = await supabase.rpc('consume_atlas_quota', { p_action: action })

  if (error) {
    throw new Error(error.message || 'Falha ao verificar limite do ATLAS.')
  }

  const quota = parseQuotaSnapshot(data)
  if (!quota.allowed) {
    throw new AtlasRateLimitError(quota)
  }

  return quota
}
