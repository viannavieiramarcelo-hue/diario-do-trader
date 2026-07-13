import {
  ATLAS_CHAT_STORAGE_KEY,
  ATLAS_CHAT_WELCOME,
  clearAtlasChatMessages,
  loadAtlasChatMessages,
  saveAtlasChatMessages
} from '../atlasChatHistory.js'

describe('atlasChatHistory', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('retorna saudação padrão sem histórico', () => {
    expect(loadAtlasChatMessages()).toEqual([ATLAS_CHAT_WELCOME])
  })

  it('persiste e restaura conversa real', () => {
    const messages = [
      ATLAS_CHAT_WELCOME,
      { role: 'user', text: 'Como está meu edge?' },
      { role: 'model', text: 'Seu edge está em **H2**.\n\n- Foque no pullback\n- Evite FOMO' }
    ]

    saveAtlasChatMessages(messages)
    expect(loadAtlasChatMessages()).toEqual(messages)
  })

  it('não persiste só a saudação', () => {
    saveAtlasChatMessages([ATLAS_CHAT_WELCOME])
    expect(localStorage.getItem(ATLAS_CHAT_STORAGE_KEY)).toBeNull()
  })

  it('descarta histórico expirado', () => {
    localStorage.setItem(
      ATLAS_CHAT_STORAGE_KEY,
      JSON.stringify({
        savedAt: Date.now() - 25 * 60 * 60 * 1000,
        messages: [ATLAS_CHAT_WELCOME, { role: 'user', text: 'oi' }, { role: 'model', text: 'olá' }]
      })
    )

    expect(loadAtlasChatMessages()).toEqual([ATLAS_CHAT_WELCOME])
    expect(localStorage.getItem(ATLAS_CHAT_STORAGE_KEY)).toBeNull()
  })

  it('clear remove o armazenamento', () => {
    saveAtlasChatMessages([
      ATLAS_CHAT_WELCOME,
      { role: 'user', text: 'teste' },
      { role: 'model', text: 'ok' }
    ])
    clearAtlasChatMessages()
    expect(localStorage.getItem(ATLAS_CHAT_STORAGE_KEY)).toBeNull()
  })
})
