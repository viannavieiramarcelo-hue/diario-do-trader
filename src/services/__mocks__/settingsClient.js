/** Mock Jest — preferências sem carregar runtime/import.meta. */

export const getProfile = jest.fn().mockResolvedValue({ success: true, data: null })
export const getSetting = jest.fn().mockResolvedValue({ success: true, data: null })
export const setSetting = jest
  .fn()
  .mockResolvedValue({ success: true, data: { key: '', value: null } })
export const getAllFlat = jest.fn().mockResolvedValue({ success: true })
export const setFlat = jest.fn().mockResolvedValue({ success: true, key: '', value: null })
