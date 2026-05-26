import { ATLAS_BYOK_REQUIRED_MESSAGE } from '@shared/atlas/atlasAccess.js'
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
    expect(msg).toMatch(/sua API Gemini/i)
    expect(msg).not.toMatch(/plataforma/i)
  })
})
