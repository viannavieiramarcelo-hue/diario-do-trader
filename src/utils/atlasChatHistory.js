/**
 * Persistência local do histórico do chat ATLAS (TTL + limite de mensagens).
 */

export const ATLAS_CHAT_STORAGE_KEY = 'atlasChat:history'
export const ATLAS_CHAT_TTL_MS = 24 * 60 * 60 * 1000
export const ATLAS_CHAT_MAX_MESSAGES = 40

export const ATLAS_CHAT_WELCOME = {
  role: 'model',
  text: 'Olá. Sou o ATLAS, seu mentor de Price Action. Como posso ajudar com sua disciplina ou análise hoje?'
}

function isValidMessage(message) {
  return (
    message &&
    typeof message === 'object' &&
    (message.role === 'user' || message.role === 'model') &&
    typeof message.text === 'string' &&
    message.text.trim().length > 0
  )
}

function hasConversationBeyondWelcome(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return false
  if (messages.length === 1 && messages[0]?.text === ATLAS_CHAT_WELCOME.text) return false
  return messages.some((message) => message.role === 'user')
}

/**
 * @returns {Array<{ role: 'user' | 'model', text: string }>}
 */
export function loadAtlasChatMessages() {
  try {
    const raw = localStorage.getItem(ATLAS_CHAT_STORAGE_KEY)
    if (!raw) return [ATLAS_CHAT_WELCOME]

    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.messages)) return [ATLAS_CHAT_WELCOME]

    const savedAt = Number(parsed.savedAt)
    if (!Number.isFinite(savedAt) || Date.now() - savedAt > ATLAS_CHAT_TTL_MS) {
      localStorage.removeItem(ATLAS_CHAT_STORAGE_KEY)
      return [ATLAS_CHAT_WELCOME]
    }

    const messages = parsed.messages.filter(isValidMessage).slice(-ATLAS_CHAT_MAX_MESSAGES)
    if (!hasConversationBeyondWelcome(messages)) return [ATLAS_CHAT_WELCOME]

    return messages
  } catch {
    return [ATLAS_CHAT_WELCOME]
  }
}

/**
 * @param {Array<{ role: string, text: string }>} messages
 */
export function saveAtlasChatMessages(messages) {
  try {
    if (!hasConversationBeyondWelcome(messages)) {
      localStorage.removeItem(ATLAS_CHAT_STORAGE_KEY)
      return
    }

    const payload = {
      savedAt: Date.now(),
      messages: messages.filter(isValidMessage).slice(-ATLAS_CHAT_MAX_MESSAGES)
    }
    localStorage.setItem(ATLAS_CHAT_STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // quota / modo privado — silencia
  }
}

export function clearAtlasChatMessages() {
  try {
    localStorage.removeItem(ATLAS_CHAT_STORAGE_KEY)
  } catch {
    // ignore
  }
}
