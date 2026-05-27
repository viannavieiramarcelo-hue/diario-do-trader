import { useCallback } from 'react'

import { useUserPreference } from './useUserPreference'

const PREF_KEY = 'stats_last_reviewed_at'

/**
 * Persistência leve do "último marcado como revisado" na Página de Performance.
 */
export default function useStatsReview() {
  const {
    value: lastReviewedAt,
    setValue,
    persist,
    loaded
  } = useUserPreference(PREF_KEY, {
    defaultValue: null,
    parse: (raw) => {
      if (!raw) return null
      const d = new Date(raw)
      return Number.isNaN(d.getTime()) ? null : d
    },
    serialize: (value) => (value instanceof Date ? value.toISOString() : value)
  })

  const markAsReviewed = useCallback(async () => {
    const now = new Date()
    setValue(now)
    await persist(now)
  }, [persist, setValue])

  const clearReview = useCallback(async () => {
    setValue(null)
    await persist(null)
  }, [persist, setValue])

  return { lastReviewedAt, markAsReviewed, clearReview, loaded }
}
