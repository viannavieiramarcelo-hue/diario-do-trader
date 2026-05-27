import {
  ACCOUNT_DELETION_NOTICE,
  DATA_RETENTION_ITEMS,
  TRADE_MEDIA_SIGNED_URL_TTL_SEC
} from '@shared/dataRetentionPolicy.js'

describe('dataRetentionPolicy', () => {
  it('não documenta contadores legados atlas_usage (BYOK-only)', () => {
    const ids = DATA_RETENTION_ITEMS.map((item) => item.id)
    expect(ids).not.toContain('atlas_usage')
  })

  it('documenta categorias principais de dados', () => {
    const ids = DATA_RETENTION_ITEMS.map((item) => item.id)
    expect(ids).toEqual(
      expect.arrayContaining(['trades', 'fiscal', 'media', 'audit_log', 'auth'])
    )
  })

  it('alinha TTL de signed URLs com mediaService', () => {
    expect(TRADE_MEDIA_SIGNED_URL_TTL_SEC).toBe(3600)
  })

  it('avisa sobre export antes da exclusão de conta', () => {
    expect(ACCOUNT_DELETION_NOTICE).toMatch(/backup json/i)
  })
})
