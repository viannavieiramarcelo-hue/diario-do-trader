/**
 * Facade de mídia — Electron (IPC → data URL) ou Supabase Storage (signed URLs + RLS).
 */

import { electronAdapter } from './electronAdapter.js'
import { isWebRuntime } from './runtime.js'
import {
  fetchTradeImageUrl,
  fetchTradeVideoUrl,
  invalidateSignedUrlForPath
} from './mediaService.js'

async function resolveImageUrlWeb(trade, options = {}) {
  const res = await fetchTradeImageUrl(trade, options)
  return res.success ? res.data : null
}

async function resolveVideoUrlWeb(trade, options = {}) {
  const res = await fetchTradeVideoUrl(trade, options)
  return res.success ? res.data : null
}

function resolveMediaApi() {
  if (isWebRuntime()) {
    return {
      resolveImageUrl: resolveImageUrlWeb,
      resolveVideoUrl: resolveVideoUrlWeb
    }
  }

  return {
    resolveImageUrl: async (trade) => {
      if (!trade?.id || !trade?.has_image) return null
      const result = await electronAdapter.getTradeMedia(trade.id, 'image')
      return result.success ? result.data : null
    },
    resolveVideoUrl: async (trade) => {
      if (!trade?.id || !trade?.has_video) return null
      const result = await electronAdapter.getTradeMedia(trade.id, 'video')
      return result.success ? result.data : null
    }
  }
}

export const mediaClient = resolveMediaApi()

export const resolveImageUrl = (trade, options) => mediaClient.resolveImageUrl(trade, options)
export const resolveVideoUrl = (trade, options) => mediaClient.resolveVideoUrl(trade, options)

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
