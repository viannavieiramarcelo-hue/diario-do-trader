import { useCallback, useEffect, useState } from 'react'

import { api } from '../services/apiClient'
import { clearGeminiApiKey, setGeminiApiKey } from '../services/atlasCredentialsService'
import { DEFAULT_PREFERENCES } from '../services/defaultPreferences'
import { flattenSettingsResponse } from '../utils/settingsPreference'
import { useSubscription } from './useSubscription'

/**
 * Carrega e persiste preferências da SettingsPage (Supabase).
 */
export function useSettingsPage() {
  const { hasAppAccess, isLoading: isAccessLoading, profile } = useSubscription()
  const [settings, setSettings] = useState({ ...DEFAULT_PREFERENCES })
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const loadSettings = useCallback(async () => {
    setLoadError(null)
    setLoaded(false)

    try {
      if (hasAppAccess) {
        const res = await api.settings.getAll()
        const flat = flattenSettingsResponse(res)

        if (flat) {
          setSettings((prev) => ({ ...prev, ...flat }))
        } else if (res?.message) {
          setLoadError(res.message)
        }
      } else {
        setSettings({ ...DEFAULT_PREFERENCES })
      }
    } catch (err) {
      setLoadError(err?.message || 'Erro ao carregar configurações.')
    } finally {
      setLoaded(true)
    }
  }, [hasAppAccess])

  useEffect(() => {
    if (isAccessLoading) return
    void loadSettings()
  }, [loadSettings, isAccessLoading])

  const savePreference = useCallback(async (key, value) => {
    const res = await api.settings.set(key, value)
    if (res?.success === false) return false
    setSettings((prev) => ({ ...prev, [key]: value }))
    return true
  }, [])

  const saveGeminiApiKey = useCallback(
    async (apiKey) => {
      const res = await setGeminiApiKey(apiKey)
      if (res?.success === false) return false
      setSettings((prev) => ({ ...prev, has_gemini_api_key: true }))
      return true
    },
    []
  )

  const clearGeminiApiKeyHandler = useCallback(async () => {
    const res = await clearGeminiApiKey()
    if (res?.success === false) return false
    setSettings((prev) => ({ ...prev, has_gemini_api_key: false }))
    return true
  }, [])

  return {
    settings,
    profile,
    loaded,
    loadError,
    hasAppAccess,
    savePreference,
    saveGeminiApiKey,
    clearGeminiApiKey: clearGeminiApiKeyHandler,
    reloadSettings: loadSettings
  }
}
