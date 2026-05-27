/**
 * Facade de mídia — Supabase Storage (signed URLs + RLS).
 */

import { fetchTradeImageUrl } from './mediaService.js'

export async function resolveImageUrl(trade, options = {}) {
  const res = await fetchTradeImageUrl(trade, options)
  return res.success ? res.data : null
}

export const mediaClient = {
  resolveImageUrl
}

/**
 * Monta lista de mídia para o MediaCarousel a partir do trade.
 */
export async function buildTradeMediaList(trade, { forceRefresh = false } = {}) {
  if (!trade) return []

  const imageSrc = await resolveImageUrl(trade, { forceRefresh })
  if (!imageSrc) return []

  return [
    {
      type: 'image',
      src: imageSrc,
      key: `image-${trade.id}`
    }
  ]
}
