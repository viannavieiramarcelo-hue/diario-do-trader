/**
 * Mensagens amigáveis para falhas ao invocar Edge Functions do ATLAS.
 */

import { APP_ACCESS_DENIED_MESSAGE } from '@shared/subscription/subscriptionAccessCore.js'

const EDGE_FUNCTION_UNAVAILABLE_PATTERNS = [
  /failed to send a request to the edge function/i,
  /requested function was not found/i,
  /function not found/i,
  /\bnot_found\b/i
]

export function isAtlasRateLimitPayload(payload) {
  return payload?.code === 'ATLAS_RATE_LIMIT' || payload?.errors?.code === 'ATLAS_RATE_LIMIT'
}

/** @deprecated Use isAtlasRateLimitPayload */
export const isAtlasPlanRateLimitPayload = isAtlasRateLimitPayload

export function isAppAccessDeniedPayload(payload) {
  if (!payload || typeof payload !== 'object') return false
  return (
    payload.code === 'APP_ACCESS_DENIED' ||
    payload.errors?.code === 'APP_ACCESS_DENIED'
  )
}

export function isAppAccessDeniedMessage(message) {
  if (!message || typeof message !== 'string') return false
  return (
    /APP_ACCESS_DENIED/i.test(message) ||
    /assinatura ou trial expirado/i.test(message) ||
    message === APP_ACCESS_DENIED_MESSAGE
  )
}

export function isAtlasRateLimitMessage(message) {
  if (!message || typeof message !== 'string') return false
  return /limite diário do atlas/i.test(message)
}

/** @deprecated Use isAtlasRateLimitMessage */
export const isAtlasPlanRateLimitMessage = isAtlasRateLimitMessage

export function isAtlasEdgeFunctionUnavailable(message) {
  if (!message || typeof message !== 'string') return false
  return EDGE_FUNCTION_UNAVAILABLE_PATTERNS.some((pattern) => pattern.test(message))
}

export function getAtlasEdgeFunctionUnavailableMessage() {
  return (
    'Não foi possível contactar o ATLAS. Verifique sua conexão e se as Edge Functions ' +
    '(atlas-analyze, atlas-report, atlas-chat) estão publicadas no Supabase.'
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

  if (isAppAccessDeniedPayload(payload) || isAppAccessDeniedMessage(message)) {
    return APP_ACCESS_DENIED_MESSAGE
  }

  if (isAtlasRateLimitPayload(payload) || isAtlasRateLimitMessage(message)) {
    return message || 'Limite diário do ATLAS atingido. Tente novamente amanhã.'
  }

  if (message) return message
  return 'Falha ao contactar o ATLAS.'
}
