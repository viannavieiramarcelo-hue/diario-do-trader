import {
  ATLAS_BYOK_DAILY_REQUEST_LIMIT,
  ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE,
  ATLAS_BYOK_QUOTA_HINT,
  ATLAS_GEMINI_MODEL
} from '../atlasAccess.js'
import { ATLAS_GEMINI_MODEL as PINNED_MODEL } from '../atlas/atlasModel.js'

describe('atlasAccess (BYOK)', () => {
  test('modelo e cota diária documentados para o usuário', () => {
    expect(ATLAS_GEMINI_MODEL).toBe(PINNED_MODEL)
    expect(ATLAS_GEMINI_MODEL).toBe('gemini-2.5-flash')
    expect(ATLAS_BYOK_DAILY_REQUEST_LIMIT).toBe(20)
    expect(ATLAS_BYOK_QUOTA_HINT).toContain('gemini-2.5-flash')
    expect(ATLAS_BYOK_QUOTA_HINT).toContain('20')
    expect(ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE).toContain('20')
  })
})
