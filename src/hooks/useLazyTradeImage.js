import { useState, useEffect, useCallback, useRef } from 'react'

import { resolveImageUrl } from '../services/mediaClient'

/**
 * Lazy load de thumbnail no TradeCard (IntersectionObserver + signed URL).
 */
export function useLazyTradeImage(trade, { rootMargin = '100px' } = {}) {
  const [imageSrc, setImageSrc] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const containerRef = useRef(null)
  const retriedRef = useRef(false)

  const loadImage = useCallback(
    async ({ forceRefresh = false } = {}) => {
      if (!trade?.has_image) {
        setImageSrc(null)
        return
      }

      setIsLoading(true)
      setHasError(false)

      try {
        const url = await resolveImageUrl(trade, { forceRefresh })
        setImageSrc(url || null)
        if (!url) setHasError(true)
      } catch (error) {
        console.error('Erro ao carregar imagem:', error)
        setImageSrc(null)
        setHasError(true)
      } finally {
        setIsLoading(false)
      }
    },
    [trade]
  )

  useEffect(() => {
    setImageSrc(null)
    setHasError(false)
    retriedRef.current = false
  }, [trade?.id, trade?.storage_path_imagem])

  useEffect(() => {
    if (!trade?.has_image || imageSrc || isLoading) return

    const node = containerRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect()
          void loadImage()
        }
      },
      { rootMargin }
    )

    observer.observe(node)
    return () => observer.disconnect()
  }, [trade?.has_image, trade?.id, imageSrc, isLoading, loadImage, rootMargin])

  const handleImageError = useCallback(() => {
    if (retriedRef.current) {
      setHasError(true)
      setImageSrc(null)
      return
    }

    retriedRef.current = true
    void loadImage({ forceRefresh: true })
  }, [loadImage])

  return {
    containerRef,
    imageSrc,
    isLoading,
    hasError,
    handleImageError
  }
}
