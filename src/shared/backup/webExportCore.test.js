import {
  WEB_BACKUP_FORMAT,
  WEB_BACKUP_FORMAT_VERSION,
  buildWebBackupFilename,
  buildWebBackupPayload,
  sanitizeSettingsForExport
} from './webExportCore.js'

describe('webExportCore', () => {
  test('sanitizeSettingsForExport remove gemini_api_key', () => {
    const result = sanitizeSettingsForExport({
      account_capital: 10000,
      gemini_api_key: 'secret'
    })

    expect(result.account_capital).toBe(10000)
    expect(result.gemini_api_key).toBeUndefined()
  })

  test('buildWebBackupPayload monta manifest e dados', () => {
    const exportedAt = new Date('2026-05-25T12:30:00.000Z')

    const payload = buildWebBackupPayload({
      trades: [{ id: 't1', ativo: 'WIN' }],
      settings: { account_capital: 5000, gemini_api_key: 'x' },
      profileEmail: 'trader@example.com',
      exportedAt
    })

    expect(payload.manifest).toMatchObject({
      format: WEB_BACKUP_FORMAT,
      formatVersion: WEB_BACKUP_FORMAT_VERSION,
      source: 'web',
      profileEmail: 'trader@example.com',
      tradeCount: 1,
      exportedAt: exportedAt.toISOString()
    })
    expect(payload.settings.gemini_api_key).toBeUndefined()
    expect(payload.trades).toHaveLength(1)
  })

  test('buildWebBackupFilename usa timestamp legível', () => {
    const filename = buildWebBackupFilename(new Date('2026-05-25T14:30:15'))

    expect(filename).toBe('diario_export_20260525_143015.json')
  })
})
