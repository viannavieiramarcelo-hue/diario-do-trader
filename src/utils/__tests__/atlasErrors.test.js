import {
  ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE,
  ATLAS_BYOK_REQUIRED_MESSAGE
} from '@shared/atlasAccess.js'
import {
  ATLAS_MODEL_BUSY_MESSAGE,
  getAtlasChatErrorMessage,
  getAtlasErrorToastMessage
} from '../atlasErrors.js'

describe('atlasErrors (BYOK-only)', () => {
  it('mapeia erro de chave ausente para mensagem de configuração', () => {
    const backendMsg =
      'Configure sua API Key do Gemini em Configurações → ATLAS antes de usar o mentor.'

    expect(getAtlasErrorToastMessage(backendMsg)).toBe(ATLAS_BYOK_REQUIRED_MESSAGE)
    expect(getAtlasChatErrorMessage(backendMsg)).toBe(ATLAS_BYOK_REQUIRED_MESSAGE)
  })

  it('mapeia quota Google 429 para mensagem da conta do usuário', () => {
    const msg = getAtlasErrorToastMessage('429 quota exceeded for user')
    expect(msg).toBe(ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE)
    expect(msg).toMatch(/20/)
    expect(msg).toMatch(/gemini-2\.5-flash/)
    expect(msg).not.toMatch(/plataforma/i)
  })

  it('mapeia acesso expirado (403 APP_ACCESS_DENIED)', () => {
    const msg = getAtlasErrorToastMessage('APP_ACCESS_DENIED')
    expect(msg).toMatch(/trial expirado/i)
  })

  it('mapeia 503 high demand (JSON cru) para mensagem amigável em português', () => {
    const raw =
      '{"error":{"code":503,"message":"This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.","status":"UNAVAILABLE"}}'

    expect(getAtlasChatErrorMessage(raw)).toBe(ATLAS_MODEL_BUSY_MESSAGE)
    expect(getAtlasErrorToastMessage(raw)).toBe(ATLAS_MODEL_BUSY_MESSAGE)
    expect(getAtlasChatErrorMessage(raw)).not.toMatch(/\{/)
    expect(getAtlasChatErrorMessage(raw)).toMatch(/alta demanda/i)
  })
})
