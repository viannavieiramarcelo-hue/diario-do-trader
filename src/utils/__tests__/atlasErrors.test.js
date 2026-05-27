import {
  ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE,
  ATLAS_BYOK_REQUIRED_MESSAGE
} from '@shared/atlasAccess.js'
import { getAtlasChatErrorMessage, getAtlasErrorToastMessage } from '../atlasErrors.js'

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
})
