/**
 * Facade de mídia — Supabase Storage (signed URLs + RLS).
 */

import {
  fetchTradeImageUrl,
  fetchTradeVideoUrl,
  invalidateSignedUrlForPath
} from './mediaService.js'

async function resolveImageUrl(trade, options = {}) {
  const res = await fetchTradeImageUrl(trade, options)
  return res.success ? res.data : null
}

async function resolveVideoUrl(trade, options = {}) {
  const res = await fetchTradeVideoUrl(trade, options)
  return res.success ? res.data : null
}

export const mediaClient = {
  resolveImageUrl,
  resolveVideoUrl
}

export { resolveImageUrl, resolveVideoUrl }

export function invalidateTradeImageUrl(storagePath) {
  invalidateSignedUrlForPath(storagePath)
}

/**
 * Monta lista de mídia para o MediaCarousel a partir do trade.
 */
export async function buildTradeMediaList(trade, { forceRefresh = false } = {}) {
  if (!trade) return []

  const options = { forceRefresh }
  const items = []

  const imageSrc = await resolveImageUrl(trade, options)
  if (imageSrc) {
    items.push({
      type: 'image',
      src: imageSrc,
      key: `image-${trade.id}`
    })
  }

  const videoSrc = await resolveVideoUrl(trade, options)
  if (videoSrc) {
    items.push({
      type: 'video',
      src: videoSrc,
      key: `video-${trade.id}`
    })
  }

  return items
}
