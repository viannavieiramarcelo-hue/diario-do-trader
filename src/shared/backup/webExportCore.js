/** Formato de export JSON do app web (trades + preferências). */
export const WEB_BACKUP_FORMAT = 'diario-do-trader-web-json'
export const WEB_BACKUP_FORMAT_VERSION = 1

/** Chaves sensíveis ou irrelevantes no export web. */
export const SETTINGS_KEYS_OMITTED_FROM_EXPORT = ['gemini_api_key']

/**
 * Remove preferências que não devem ir para o arquivo exportado.
 * @param {Record<string, unknown>} settings
 */
export function sanitizeSettingsForExport(settings) {
  const sanitized = { ...(settings ?? {}) }

  for (const key of SETTINGS_KEYS_OMITTED_FROM_EXPORT) {
    delete sanitized[key]
  }

  return sanitized
}

/**
 * Monta o payload JSON exportável.
 * @param {object} params
 * @param {unknown[]} params.trades
 * @param {Record<string, unknown>} params.settings
 * @param {string | null | undefined} [params.profileEmail]
 * @param {Date} [params.exportedAt]
 * @param {string} [params.appVersion]
 */
export function buildWebBackupPayload({
  trades,
  settings,
  profileEmail = null,
  exportedAt = new Date(),
  appVersion = '1.0.0'
}) {
  const tradeList = Array.isArray(trades) ? trades : []

  return {
    manifest: {
      format: WEB_BACKUP_FORMAT,
      formatVersion: WEB_BACKUP_FORMAT_VERSION,
      appVersion,
      exportedAt: exportedAt.toISOString(),
      source: 'web',
      profileEmail: profileEmail ?? null,
      tradeCount: tradeList.length
    },
    settings: sanitizeSettingsForExport(settings),
    trades: tradeList
  }
}

/**
 * Nome sugerido para download (ex.: diario_export_20260525_143015.json).
 * @param {Date} [date]
 */
export function buildWebBackupFilename(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0')

  const timestamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join('')

  const clock = [pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds())].join('')

  return `diario_export_${timestamp}_${clock}.json`
}
