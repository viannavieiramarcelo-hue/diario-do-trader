import {
  getAtlasEdgeFunctionUnavailableMessage,
  isAppAccessDeniedMessage,
  isAtlasEdgeFunctionUnavailable
} from './atlasInvokeErrors.js'
import {
  ATLAS_BYOK_QUOTA_EXCEEDED_CHAT_MESSAGE,
  ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE,
  ATLAS_BYOK_REQUIRED_MESSAGE
} from '@shared/atlasAccess.js'
import { APP_ACCESS_DENIED_MESSAGE } from '@shared/subscription/subscriptionAccessCore.js'

/** Alta demanda / sobrecarga temporária do modelo Gemini (ex.: HTTP 503 UNAVAILABLE). */
export const ATLAS_MODEL_BUSY_MESSAGE =
  'O modelo está com alta demanda no momento. Isso costuma ser temporário — tente novamente em alguns instantes.'

function isAtlasByokMissingMessage(message) {
  if (!message || typeof message !== 'string') return false
  return /configur.*api key|chave gemini|google ai studio|gemini_api_key|GEMINI_API_KEY|não configurad/i.test(
    message
  )
}

/**
 * Detecta sobrecarga temporária do Gemini (503 / high demand / UNAVAILABLE),
 * inclusive quando a mensagem chega como JSON cru da API.
 * @param {string} [message]
 */
export function isAtlasModelBusyMessage(message) {
  if (!message || typeof message !== 'string') return false
  return (
    /\b503\b/.test(message) ||
    /high demand/i.test(message) ||
    /"status"\s*:\s*"UNAVAILABLE"/i.test(message) ||
    /\bUNAVAILABLE\b/.test(message)
  )
}

/** Evita exibir JSON cru de erro da API no chat/toast. */
function isRawApiErrorPayload(message) {
  if (!message || typeof message !== 'string') return false
  const trimmed = message.trim()
  return trimmed.startsWith('{') && /"error"\s*:/.test(trimmed)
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

  if (isAppAccessDeniedMessage(errorMsg)) {
    return APP_ACCESS_DENIED_MESSAGE
  }

  if (isAtlasByokMissingMessage(errorMsg)) {
    return ATLAS_BYOK_REQUIRED_MESSAGE
  }

  if (/429|quota/i.test(errorMsg)) {
    return ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE
  }

  if (isAtlasModelBusyMessage(errorMsg)) {
    return ATLAS_MODEL_BUSY_MESSAGE
  }

  if (isRawApiErrorPayload(errorMsg)) {
    return 'O ATLAS encontrou um problema temporário. Tente novamente em alguns instantes.'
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

  if (isAppAccessDeniedMessage(message)) {
    return APP_ACCESS_DENIED_MESSAGE
  }

  if (isAtlasByokMissingMessage(message)) {
    return ATLAS_BYOK_REQUIRED_MESSAGE
  }

  if (message && /429|quota/i.test(message)) {
    return ATLAS_BYOK_QUOTA_EXCEEDED_CHAT_MESSAGE
  }

  if (isAtlasModelBusyMessage(message)) {
    return ATLAS_MODEL_BUSY_MESSAGE
  }

  if (isRawApiErrorPayload(message)) {
    return 'Desculpe, tive um problema temporário com meus servidores. Tente novamente em instantes.'
  }

  return message || 'Desculpe, tive um problema de conexão com meus servidores.'
}
