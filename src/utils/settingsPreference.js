/**
 * Helpers para respostas de preferências (IPC flat ou settingsService `{ success, data }`).
 */

export function unwrapSettingValue(res, fallback = null) {
  if (res == null) return fallback

  if (typeof res === 'object' && 'success' in res) {
    if (res.success === false) return fallback
    if ('data' in res) return res.data ?? fallback
    if ('value' in res) return res.value ?? fallback
    return fallback
  }

  return res ?? fallback
}

/** Extrai chaves de preferência de `getAll` (flat IPC ou getAllFlat). */
export function flattenSettingsResponse(res) {
  if (!res || res.success === false) return null

  const { success: _success, message: _message, errors: _errors, data, ...rest } = res

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return { ...rest, ...data }
  }

  return rest
}
