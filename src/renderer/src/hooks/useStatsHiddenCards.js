import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/apiClient'

const PREF_KEY = 'stats_hidden_cards'

/**
 * Persistência leve da lista de bento cards ocultos pelo usuário na Página de
 * Performance. Armazena array de IDs em userPreferences.
 *
 * IDs reconhecidos (livre para crescer):
 *  - 'institutional'
 *  - 'behavioral'
 *  - 'timing'
 *  - 'setups'
 *  - 'execution'
 *  - 'next-actions'
 *
 * KPIs principais e curva de equity NÃO devem ser ocultáveis para preservar
 * a integridade do bento grid (areas fixas).
 */
export default function useStatsHiddenCards() {
  const [hidden, setHidden] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    const fetchPref = async () => {
      try {
        if (!window?.api?.settings?.get) {
          if (!cancelled) setLoaded(true)
          return
        }
        const res = await api.settings.get(PREF_KEY)
        if (cancelled) return
        const raw = res?.data ?? res ?? []
        if (Array.isArray(raw)) {
          setHidden(raw.filter((x) => typeof x === 'string'))
        }
      } catch {
        // Falha silenciosa — feature opcional
      } finally {
        if (!cancelled) setLoaded(true)
      }
    }
    fetchPref()
    return () => {
      cancelled = true
    }
  }, [])

  const persist = useCallback(async (next) => {
    try {
      if (window?.api?.settings?.set) {
        await api.settings.set(PREF_KEY, next)
      }
    } catch {
      // ignore
    }
  }, [])

  const isHidden = useCallback((id) => hidden.includes(id), [hidden])

  const hide = useCallback(
    (id) => {
      setHidden((prev) => {
        if (prev.includes(id)) return prev
        const next = [...prev, id]
        persist(next)
        return next
      })
    },
    [persist]
  )

  const show = useCallback(
    (id) => {
      setHidden((prev) => {
        if (!prev.includes(id)) return prev
        const next = prev.filter((x) => x !== id)
        persist(next)
        return next
      })
    },
    [persist]
  )

  const clearAll = useCallback(() => {
    setHidden([])
    persist([])
  }, [persist])

  return { hidden, isHidden, hide, show, clearAll, loaded }
}
