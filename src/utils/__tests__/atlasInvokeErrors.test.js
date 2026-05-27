import { APP_ACCESS_DENIED_MESSAGE } from '@shared/subscription/subscriptionAccessCore.js'
import {
  isAppAccessDeniedMessage,
  isAppAccessDeniedPayload,
  mapAtlasInvokeError
} from '../atlasInvokeErrors.js'

describe('atlasInvokeErrors', () => {
  it('detecta APP_ACCESS_DENIED no payload 403', () => {
    expect(isAppAccessDeniedPayload({ errors: { code: 'APP_ACCESS_DENIED' } })).toBe(true)
    expect(isAppAccessDeniedPayload({ code: 'APP_ACCESS_DENIED' })).toBe(true)
    expect(isAppAccessDeniedPayload({ message: 'outro erro' })).toBe(false)
  })

  it('mapAtlasInvokeError retorna mensagem de assinatura expirada', async () => {
    const error = {
      message: 'Edge Function returned a non-2xx status code',
      context: {
        json: async () => ({
          success: false,
          message: 'Assinatura ou trial expirado. Renove o acesso para continuar.',
          errors: { code: 'APP_ACCESS_DENIED' }
        })
      }
    }

    await expect(mapAtlasInvokeError(error)).resolves.toBe(APP_ACCESS_DENIED_MESSAGE)
  })

  it('isAppAccessDeniedMessage reconhece texto do backend', () => {
    expect(
      isAppAccessDeniedMessage('Assinatura ou trial expirado. Renove o acesso para continuar.')
    ).toBe(true)
  })
})
