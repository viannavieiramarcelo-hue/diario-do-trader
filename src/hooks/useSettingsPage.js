import { useCallback, useEffect, useState } from 'react'

import { api } from '../services/apiClient'
import { DEFAULT_PREFERENCES } from '../services/defaultPreferences'
import { getProfile } from '../services/settingsClient'
import { flattenSettingsResponse } from '../utils/settingsPreference'

/**
 * Carrega e persiste preferências da SettingsPage (Supabase).
 */
export function useSettingsPage() {
  const [settings, setSettings] = useState({ ...DEFAULT_PREFERENCES })
  const [profile, setProfile] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const loadSettings = useCallback(async () => {
    setLoadError(null)

    try {
      const res = await api.settings.getAll()
      const flat = flattenSettingsResponse(res)

      if (flat) {
        setSettings((prev) => ({ ...prev, ...flat }))
      } else if (res?.message) {
        setLoadError(res.message)
      }

      const profileRes = await getProfile()
      if (profileRes?.success) {
        setProfile(profileRes.data)
      }
    } catch (err) {
      setLoadError(err?.message || 'Erro ao carregar configurações.')
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  const savePreference = useCallback(async (key, value) => {
    const res = await api.settings.set(key, value)
    if (res?.success === false) return false
    setSettings((prev) => ({ ...prev, [key]: value }))
    return true
  }, [])

  return {
    settings,
    profile,
    loaded,
    loadError,
    savePreference,
    reloadSettings: loadSettings
  }
}
