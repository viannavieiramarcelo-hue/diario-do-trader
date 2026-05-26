/** Bucket Supabase para imagens de trades (migration 20260525120600). */
export const TRADE_MEDIA_BUCKET = 'trade-media'

/**
 * Path relativo no bucket: {userId}/{tradeId}/{filename}
 * @param {string} userId
 * @param {string} tradeId
 * @param {string} filename
 */
export function buildTradeImageStoragePath(userId, tradeId, filename) {
  return `${userId}/${tradeId}/${filename}`
}

/**
 * Extrai extensão segura a partir de um File ou mime type.
 * @param {File} file
 */
export function inferImageExtension(file) {
  const byMime = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp'
  }
  if (file?.type && byMime[file.type]) return byMime[file.type]
  const fromName = file?.name?.split('.').pop()?.toLowerCase()
  if (fromName && ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fromName)) {
    return fromName === 'jpeg' ? 'jpg' : fromName
  }
  return 'jpg'
}
