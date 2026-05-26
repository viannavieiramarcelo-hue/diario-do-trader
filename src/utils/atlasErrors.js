import {
  getAtlasEdgeFunctionUnavailableMessage,
  isAtlasEdgeFunctionUnavailable,
  isAtlasPlanRateLimitMessage
} from './atlasInvokeErrors.js'
import { ATLAS_BYOK_REQUIRED_MESSAGE } from '@shared/atlas/atlasAccess.js'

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

  if (isAtlasByokMissingMessage(errorMsg)) {
    return ATLAS_BYOK_REQUIRED_MESSAGE
  }

  if (/429|quota/i.test(errorMsg)) {
    return 'Limite diário da sua API Gemini atingido. Tente amanhã ou revise a cota no Google AI Studio.'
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

  if (isAtlasByokMissingMessage(message)) {
    return ATLAS_BYOK_REQUIRED_MESSAGE
  }

  if (message && /429|quota/i.test(message)) {
    return 'Limite da sua API Gemini atingido. Tente novamente mais tarde.'
  }

  return message || 'Desculpe, tive um problema de conexão com meus servidores.'
}
