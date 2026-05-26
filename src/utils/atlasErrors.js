import {
  getAtlasEdgeFunctionUnavailableMessage,
  isAtlasEdgeFunctionUnavailable,
  isAtlasPlanRateLimitMessage
} from './atlasInvokeErrors.js'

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

  if (/429|quota/i.test(errorMsg)) {
    return 'Limite gratuito diário da API do Gemini atingido. Tente novamente amanhã ou cadastre um cartão de crédito no Google AI Studio.'
  }

  if (/503/.test(errorMsg)) {
    return 'Servidores do Google estão sobrecarregados no momento. Tente novamente em alguns instantes.'
  }

  if (/não configurad|gemini_api_key|GEMINI_API_KEY/i.test(errorMsg)) {
    return 'O serviço ATLAS não está disponível no momento. Tente novamente mais tarde.'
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

  if (message && /429|quota/i.test(message)) {
    return 'Limite de cota da API atingido. Tente novamente mais tarde.'
  }

  if (message && /não configurad|gemini_api_key|GEMINI_API_KEY/i.test(message)) {
    return 'O chat ATLAS não está disponível no momento. Tente novamente mais tarde.'
  }

  return message || 'Desculpe, tive um problema de conexão com meus servidores.'
}
