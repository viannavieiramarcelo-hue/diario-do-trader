import { isWebRuntime } from '../services/runtime.js'
import {
  getAtlasEdgeFunctionUnavailableMessage,
  isAtlasEdgeFunctionUnavailable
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

  if (/429|quota/i.test(errorMsg)) {
    return 'Limite gratuito diário da API do Gemini atingido. Tente novamente amanhã ou cadastre um cartão de crédito no Google AI Studio.'
  }

  if (/503/.test(errorMsg)) {
    return 'Servidores do Google estão sobrecarregados no momento. Tente novamente em alguns instantes.'
  }

  if (/não configurad|gemini_api_key|GEMINI_API_KEY/i.test(errorMsg)) {
    if (isWebRuntime()) {
      return 'O serviço ATLAS não está disponível no momento. Tente novamente mais tarde.'
    }
    return 'Configure a API Key do Gemini em Configurações para usar o ATLAS.'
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

  if (message && /429|quota/i.test(message)) {
    return 'Limite de cota da API atingido. Tente novamente mais tarde.'
  }

  if (message && /não configurad|gemini_api_key|GEMINI_API_KEY/i.test(message)) {
    if (isWebRuntime()) {
      return 'O chat ATLAS não está disponível no momento. Tente novamente mais tarde.'
    }
    return 'Configure a API Key do Gemini em Configurações para usar o chat.'
  }

  return message || 'Desculpe, tive um problema de conexão com meus servidores.'
}
