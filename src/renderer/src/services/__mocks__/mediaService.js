/** Mock Jest — mídia Supabase sem carregar storage real. */

const ok = (data = null) => Promise.resolve({ success: true, data })

export const uploadTradeImageDataUrl = jest.fn().mockResolvedValue('user/trade/image.jpg')
export const removeTradeMediaAtPath = jest.fn().mockResolvedValue(undefined)
export const resolveImagePathForSave = jest.fn().mockResolvedValue({ path: null, removeOld: null })
export const resolveVideoPathForSave = jest.fn().mockReturnValue({ path: null })
export const resolveStoredMediaToUrl = jest.fn().mockResolvedValue(null)
export const createSignedUrlsForStoragePaths = jest.fn().mockResolvedValue(new Map())
export const resolveTradeImageUrl = jest.fn().mockResolvedValue(null)
export const resolveTradeVideoUrl = jest.fn().mockResolvedValue(null)
export const getTradeMedia = jest.fn().mockResolvedValue(null)
export const fetchTradeImageUrl = jest.fn(ok)
export const fetchTradeVideoUrl = jest.fn(ok)
export const fetchTradeMedia = jest.fn(ok)
export const invalidateSignedUrlForPath = jest.fn()
export const clearSignedUrlCache = jest.fn()

export const mediaService = {
  uploadTradeImageDataUrl,
  removeTradeMediaAtPath,
  resolveImagePathForSave,
  resolveVideoPathForSave,
  resolveStoredMediaToUrl,
  createSignedUrlsForStoragePaths,
  resolveTradeImageUrl,
  resolveTradeVideoUrl,
  getTradeMedia,
  fetchTradeImageUrl,
  fetchTradeVideoUrl,
  fetchTradeMedia,
  clearSignedUrlCache
}
