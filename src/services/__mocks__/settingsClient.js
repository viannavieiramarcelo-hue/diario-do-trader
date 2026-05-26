/** Mock Jest — preferências sem carregar runtime/import.meta. */

export const getProfile = jest.fn().mockResolvedValue({ success: true, data: null })
export const getSetting = jest.fn().mockResolvedValue({ success: true, data: null })
export const setSetting = jest.fn().mockResolvedValue({ success: true, data: { key: '', value: null } })
export const getAllSettings = jest.fn().mockResolvedValue({ success: true, data: {} })
export const resetSettings = jest.fn().mockResolvedValue({ success: true, data: { message: 'ok' } })
export const getAllFlat = jest.fn().mockResolvedValue({ success: true })
export const setFlat = jest.fn().mockResolvedValue({ success: true, key: '', value: null })

export const settingsClient = {
  getProfile,
  get: getSetting,
  set: setSetting,
  getAll: getAllSettings,
  reset: resetSettings
}

export const settingsService = settingsClient
