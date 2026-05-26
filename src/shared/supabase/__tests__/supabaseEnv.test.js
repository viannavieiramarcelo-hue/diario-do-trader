import {
  assertSupabaseBuildEnv,
  isValidAnonKey,
  isValidSupabaseUrl,
  validateSupabaseBuildEnv
} from '@shared/supabase/supabaseEnv.js'

const VALID_URL = 'https://xqkqndxiqiefwhkowhcx.supabase.co'
const VALID_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRlc3QifQ.signature-extra-padding-for-length-check'

describe('supabaseEnv', () => {
  it('aceita URL e anon key válidas', () => {
    expect(isValidSupabaseUrl(VALID_URL)).toBe(true)
    expect(isValidAnonKey(VALID_KEY)).toBe(true)
    expect(validateSupabaseBuildEnv({ url: VALID_URL, anonKey: VALID_KEY }).ok).toBe(true)
  })

  it('rejeita placeholders do .env.example', () => {
    const result = validateSupabaseBuildEnv({
      url: 'https://SEU-PROJECT-REF.supabase.co',
      anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    })

    expect(result.ok).toBe(false)
    expect(result.errors.join(' ')).toMatch(/placeholder/i)
  })

  it('rejeita env ausente (simula CI sem variáveis)', () => {
    const result = validateSupabaseBuildEnv({ url: '', anonKey: '' })

    expect(result.ok).toBe(false)
    expect(result.errors).toEqual(
      expect.arrayContaining(['VITE_SUPABASE_URL ausente.', 'VITE_SUPABASE_ANON_KEY ausente.'])
    )
  })

  it('assertSupabaseBuildEnv lança erro explícito para build', () => {
    expect(() => assertSupabaseBuildEnv({ url: '', anonKey: '' })).toThrow(
      /Build de produção bloqueado/i
    )
  })
})
