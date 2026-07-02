import { ATLAS_GEMINI_KEY_PREF, isBlockedPreferenceKey } from '../atlasCredentialsService.js'

describe('BYOK Gemini — preferências', () => {
  test('isBlockedPreferenceKey bloqueia chave legada no KV', () => {
    expect(isBlockedPreferenceKey(ATLAS_GEMINI_KEY_PREF)).toBe(true)
    expect(isBlockedPreferenceKey('account_capital')).toBe(false)
  })
})
