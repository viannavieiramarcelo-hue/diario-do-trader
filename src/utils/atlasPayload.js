/** Campos pesados removidos antes de enviar stats ao ATLAS (limite de tokens). */
const HEAVY_STATS_KEYS = [
  'equityCurve',
  'equityCurveR',
  'streaks',
  'calculateRMultipleForTrade',
  'statsBySetup'
]

/**
 * Remove arrays/funções grandes do payload de estatísticas.
 * @param {object|null|undefined} payload
 */
export function sanitizeStatsPayloadForAtlas(payload) {
  if (!payload || typeof payload !== 'object') {
    return {}
  }

  const sanitized = { ...payload }
  for (const key of HEAVY_STATS_KEYS) {
    delete sanitized[key]
  }
  return sanitized
}
