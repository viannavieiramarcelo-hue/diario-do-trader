import {
  ACCOUNT_DELETION_NOTICE,
  ATLAS_USAGE_RETENTION_DAYS,
  DATA_RETENTION_ITEMS,
  TRADE_MEDIA_SIGNED_URL_TTL_SEC
} from '@shared/dataRetentionPolicy.js'

describe('dataRetentionPolicy', () => {
  it('define retenção de atlas_usage em 90 dias', () => {
    expect(ATLAS_USAGE_RETENTION_DAYS).toBe(90)
  })

  it('documenta categorias principais de dados', () => {
    const ids = DATA_RETENTION_ITEMS.map((item) => item.id)
    expect(ids).toEqual(
      expect.arrayContaining(['trades', 'fiscal', 'media', 'atlas_usage', 'auth'])
    )
  })

  it('alinha TTL de signed URLs com mediaService', () => {
    expect(TRADE_MEDIA_SIGNED_URL_TTL_SEC).toBe(3600)
  })

  it('avisa sobre export antes da exclusão de conta', () => {
    expect(ACCOUNT_DELETION_NOTICE).toMatch(/backup json/i)
  })
})
