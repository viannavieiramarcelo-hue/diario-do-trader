import { useCallback, useEffect, useState } from 'react'

import { getSetting, setSetting } from '../services/settingsClient'
import { unwrapSettingValue } from '../utils/settingsPreference'

/**
 * Preferência única persistida (Electron SQLite ou Supabase user_preferences).
 *
 * @param {string} key
 * @param {{ defaultValue?: *, parse?: Function, serialize?: Function }} [options]
 */
export function useUserPreference(
  key,
  { defaultValue = null, parse = (value) => value, serialize = (value) => value } = {}
) {
  const [value, setValue] = useState(defaultValue)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const res = await getSetting(key)
        if (cancelled) return
        setValue(parse(unwrapSettingValue(res, defaultValue)))
      } catch {
        // preferência opcional — degrada para defaultValue
      } finally {
        if (!cancelled) setLoaded(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [key])

  const persist = useCallback(
    async (next) => {
      try {
        const res = await setSetting(key, serialize(next))
        return res?.success !== false
      } catch {
        return false
      }
    },
    [key, serialize]
  )

  const setValueAndPersist = useCallback(
    async (next) => {
      setValue(next)
      return persist(next)
    },
    [persist]
  )

  return { value, setValue, setValueAndPersist, persist, loaded }
}
