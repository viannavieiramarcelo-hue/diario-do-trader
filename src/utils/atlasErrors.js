import {
  getAtlasEdgeFunctionUnavailableMessage,
  isAppAccessDeniedMessage,
  isAtlasEdgeFunctionUnavailable,
  isAtlasPlanRateLimitMessage
} from './atlasInvokeErrors.js'
import {
  ATLAS_BYOK_QUOTA_EXCEEDED_CHAT_MESSAGE,
  ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE,
  ATLAS_BYOK_REQUIRED_MESSAGE
} from '@shared/atlasAccess.js'
import { APP_ACCESS_DENIED_MESSAGE } from '@shared/subscription/subscriptionAccessCore.js'

function isAtlasByokMissingMessage(message) {
  if (!message || typeof message !== 'string') return false
  return /configur.*api key|chave gemini|google ai studio|gemini_api_key|GEMINI_API_KEY|não configurad/i.test(
    message
  )
}

/**
 * Mensagem amigável para toasts quando o ATLAS falha.
 * @param {string} [message]
 */
export function getAtlasErrorToastMessage(message) {
  if (isAtlasEdgeFunctionUnavailable(message)) {
    return getAtlasEdgeFunctionUnavailableMessage()
  }

  const errorMsg = message || 'O ATLAS retornou uma resposta inválida.'

  if (isAtlasPlanRateLimitMessage(errorMsg)) {
    return errorMsg
  }

  if (isAppAccessDeniedMessage(errorMsg)) {
    return APP_ACCESS_DENIED_MESSAGE
  }

  if (isAtlasByokMissingMessage(errorMsg)) {
    return ATLAS_BYOK_REQUIRED_MESSAGE
  }

  if (/429|quota/i.test(errorMsg)) {
    return ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE
  }

  if (/503/.test(errorMsg)) {
    return 'Servidores do Google estão sobrecarregados no momento. Tente novamente em alguns instantes.'
  }

  return `Erro do ATLAS: ${errorMsg}`
}

/**
 * Mensagem curta para falhas no chat ATLAS.
 * @param {string} [message]
 */
export function getAtlasChatErrorMessage(message) {
  if (isAtlasEdgeFunctionUnavailable(message)) {
    return getAtlasEdgeFunctionUnavailableMessage()
  }

  if (isAtlasPlanRateLimitMessage(message)) {
    return message
  }

  if (isAppAccessDeniedMessage(message)) {
    return APP_ACCESS_DENIED_MESSAGE
  }

  if (isAtlasByokMissingMessage(message)) {
    return ATLAS_BYOK_REQUIRED_MESSAGE
  }

  if (message && /429|quota/i.test(message)) {
    return ATLAS_BYOK_QUOTA_EXCEEDED_CHAT_MESSAGE
  }

  return message || 'Desculpe, tive um problema de conexão com meus servidores.'
}
