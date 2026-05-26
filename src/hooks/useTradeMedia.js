import { useState, useEffect, useCallback } from 'react'

import { buildTradeMediaList } from '../services/mediaClient'

/**
 * Carrega imagem/vídeo do trade para o MediaCarousel (detalhes).
 */
export function useTradeMedia(trade, { enabled = true } = {}) {
  const [mediaList, setMediaList] = useState([])
  const [mediaIndex, setMediaIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  const reloadMedia = useCallback(
    async ({ forceRefresh = false } = {}) => {
      if (!trade || !enabled) {
        setMediaList([])
        setMediaIndex(0)
        return
      }

      setIsLoading(true)
      try {
        const items = await buildTradeMediaList(trade, { forceRefresh })
        setMediaList(items)
        setMediaIndex(0)
      } catch (error) {
        console.error('Erro ao carregar mídia do trade:', error)
        setMediaList([])
      } finally {
        setIsLoading(false)
      }
    },
    [trade, enabled]
  )

  useEffect(() => {
    if (!enabled || !trade) {
      setMediaList([])
      setMediaIndex(0)
      return
    }

    void reloadMedia()
  }, [enabled, trade, reloadMedia])

  return {
    mediaList,
    mediaIndex,
    setMediaIndex,
    isLoading,
    reloadMedia
  }
}
