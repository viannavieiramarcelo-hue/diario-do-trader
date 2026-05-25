import { useState, useEffect } from 'react'

import { resolveImageUrl } from '../services/mediaClient'

/**
 * Carrega preview da imagem ao editar um trade existente.
 */
export function useTradeEditImage(trade, { enabled = true } = {}) {
  const [previewUrl, setPreviewUrl] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!enabled || !trade?.has_image) {
      setPreviewUrl(null)
      setIsLoading(false)
      return
    }

    let cancelled = false
    setIsLoading(true)

    resolveImageUrl(trade)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url || null)
      })
      .catch((error) => {
        console.error('Erro ao carregar imagem existente:', error)
        if (!cancelled) setPreviewUrl(null)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [enabled, trade?.id, trade?.has_image, trade?.storage_path_imagem])

  return { previewUrl, isLoading }
}
