import { useCallback, useEffect, useState } from 'react'

const PREF_KEY = 'stats_last_reviewed_at'

/**
 * Persistência leve do "último marcado como revisado" na Página de Performance.
 *
 * Lê `stats_last_reviewed_at` em userPreferences (ISO string ou null) e devolve:
 *  - lastReviewedAt: Date | null
 *  - markAsReviewed: função idempotente que grava `new Date().toISOString()`.
 *  - clearReview: zera (útil para testes/configuração).
 *  - loaded: indica se já houve fetch inicial (evita flicker).
 *
 * Robusto a ambientes sem `window.api.settings` (storybook/jest) — degrada para
 * estado em memória nesses casos.
 */
export default function useStatsReview() {
  const [lastReviewedAt, setLastReviewedAt] = useState(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    const fetchPref = async () => {
      try {
        if (!window?.api?.settings?.get) {
          if (!cancelled) setLoaded(true)
          return
        }
        const res = await window.api.settings.get(PREF_KEY)
        if (cancelled) return
        const raw = res?.data ?? res ?? null
        if (raw) {
          const d = new Date(raw)
          if (!Number.isNaN(d.getTime())) setLastReviewedAt(d)
        }
      } catch {
        // Silencioso — preferência opcional
      } finally {
        if (!cancelled) setLoaded(true)
      }
    }
    fetchPref()
    return () => {
      cancelled = true
    }
  }, [])

  const markAsReviewed = useCallback(async () => {
    const now = new Date()
    setLastReviewedAt(now)
    try {
      if (window?.api?.settings?.set) {
        await window.api.settings.set(PREF_KEY, now.toISOString())
      }
    } catch {
      // Persistência opcional
    }
  }, [])

  const clearReview = useCallback(async () => {
    setLastReviewedAt(null)
    try {
      if (window?.api?.settings?.set) {
        await window.api.settings.set(PREF_KEY, null)
      }
    } catch {
      // Persistência opcional
    }
  }, [])

  return { lastReviewedAt, markAsReviewed, clearReview, loaded }
}
