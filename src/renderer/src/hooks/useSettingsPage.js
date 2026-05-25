import { useCallback, useEffect, useState } from 'react'

import { api, apiRuntime } from '../services/apiClient'
import { DEFAULT_PREFERENCES } from '../services/defaultPreferences'
import { getProfile } from '../services/settingsClient'
import { flattenSettingsResponse } from '../utils/settingsPreference'

/**
 * Carrega e persiste preferências da SettingsPage (runtime Electron ou web).
 * Campos de backup local (backup_location, backup_interval_hours) só são resolvidos no desktop.
 */
export function useSettingsPage() {
  const isWeb = apiRuntime.isWeb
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
        if (!isWeb && !flat.backup_location) {
          const folderRes = await api.settings.getBackupFolder()
          flat.backup_location = folderRes?.data ?? flat.backup_location
        }
        setSettings((prev) => ({ ...prev, ...flat }))
      } else if (res?.message) {
        setLoadError(res.message)
      }

      if (isWeb) {
        const profileRes = await getProfile()
        if (profileRes?.success) {
          setProfile(profileRes.data)
        }
      }
    } catch (err) {
      setLoadError(err?.message || 'Erro ao carregar configurações.')
    } finally {
      setLoaded(true)
    }
  }, [isWeb])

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
    isWeb,
    isDesktop: !isWeb,
    savePreference,
    reloadSettings: loadSettings
  }
}
