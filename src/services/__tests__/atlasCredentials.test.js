import { ATLAS_GEMINI_KEY_PREF } from '@shared/atlas/constants.js'
import { isBlockedPreferenceKey } from '../atlasCredentialsService.js'
import {
  SETTINGS_KEYS_OMITTED_FROM_EXPORT,
  sanitizeSettingsForExport
} from '@shared/backup/webExportCore.js'

describe('BYOK Gemini — export e preferências', () => {
  test('sanitizeSettingsForExport remove gemini_api_key legado', () => {
    const result = sanitizeSettingsForExport({
      account_capital: 5000,
      gemini_api_key: 'AIza-secret-should-not-export'
    })

    expect(result.gemini_api_key).toBeUndefined()
    expect(result.account_capital).toBe(5000)
  })

  test('has_gemini_api_key boolean pode permanecer no export (não é segredo)', () => {
    const result = sanitizeSettingsForExport({
      has_gemini_api_key: true
    })

    expect(result.has_gemini_api_key).toBe(true)
  })

  test('SETTINGS_KEYS_OMITTED_FROM_EXPORT inclui gemini_api_key', () => {
    expect(SETTINGS_KEYS_OMITTED_FROM_EXPORT).toContain('gemini_api_key')
    expect(SETTINGS_KEYS_OMITTED_FROM_EXPORT).not.toContain('has_gemini_api_key')
  })

  test('isBlockedPreferenceKey bloqueia chave legada no KV', () => {
    expect(isBlockedPreferenceKey(ATLAS_GEMINI_KEY_PREF)).toBe(true)
    expect(isBlockedPreferenceKey('account_capital')).toBe(false)
  })
})
