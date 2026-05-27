import { useCallback } from 'react'

import { useUserPreference } from './useUserPreference'

const PREF_KEY = 'stats_hidden_cards'

/**
 * Persistência leve da lista de bento cards ocultos pelo usuário na Página de
 * Performance. Armazena array de IDs em userPreferences.
 */
export default function useStatsHiddenCards() {
  const {
    value: hidden,
    setValue,
    persist,
    loaded
  } = useUserPreference(PREF_KEY, {
    defaultValue: [],
    parse: (raw) => (Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [])
  })

  const isHidden = useCallback((id) => hidden.includes(id), [hidden])

  const hide = useCallback(
    (id) => {
      setValue((prev) => {
        if (prev.includes(id)) return prev
        const next = [...prev, id]
        void persist(next)
        return next
      })
    },
    [persist, setValue]
  )

  const show = useCallback(
    (id) => {
      setValue((prev) => {
        if (!prev.includes(id)) return prev
        const next = prev.filter((x) => x !== id)
        void persist(next)
        return next
      })
    },
    [persist, setValue]
  )

  const clearAll = useCallback(() => {
    setValue([])
    void persist([])
  }, [persist, setValue])

  return { hidden, isHidden, hide, show, clearAll, loaded }
}
