/**
 * Mensagens amigáveis para falhas ao invocar Edge Functions do ATLAS.
 */

const EDGE_FUNCTION_UNAVAILABLE_PATTERNS = [
  /failed to send a request to the edge function/i,
  /requested function was not found/i,
  /function not found/i,
  /\bnot_found\b/i
]

export function isAtlasPlanRateLimitPayload(payload) {
  return payload?.code === 'ATLAS_RATE_LIMIT' || payload?.errors?.code === 'ATLAS_RATE_LIMIT'
}

export function isAtlasPlanRateLimitMessage(message) {
  if (!message || typeof message !== 'string') return false
  return /limite diário do atlas/i.test(message)
}

export function isAtlasEdgeFunctionUnavailable(message) {
  if (!message || typeof message !== 'string') return false
  return EDGE_FUNCTION_UNAVAILABLE_PATTERNS.some((pattern) => pattern.test(message))
}

export function getAtlasEdgeFunctionUnavailableMessage() {
  return (
    'O ATLAS ainda não está publicado no Supabase. ' +
    'Execute o deploy das Edge Functions (atlas-analyze, atlas-report, atlas-chat) e configure GEMINI_API_KEY nos secrets do projeto.'
  )
}

/**
 * @param {unknown} error
 */
export async function mapAtlasInvokeError(error) {
  if (!error) return 'Falha ao contactar o ATLAS.'

  let message = typeof error.message === 'string' ? error.message : ''
  let payload = null

  if (error.context && typeof error.context.json === 'function') {
    try {
      payload = await error.context.json()
      if (payload?.message) {
        message = payload.message
      }
    } catch {
      // ignora parse do corpo de erro
    }
  }

  if (isAtlasEdgeFunctionUnavailable(message)) {
    return getAtlasEdgeFunctionUnavailableMessage()
  }

  if (isAtlasPlanRateLimitPayload(payload) || isAtlasPlanRateLimitMessage(message)) {
    return message || 'Limite diário do ATLAS atingido no seu plano.'
  }

  if (message) return message
  return 'Falha ao contactar o ATLAS.'
}
