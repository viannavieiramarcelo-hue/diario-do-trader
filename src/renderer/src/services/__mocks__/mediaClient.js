/** Mock Jest — URLs de mídia sem IPC/Storage. */

export const resolveImageUrl = jest.fn().mockResolvedValue(null)
export const resolveVideoUrl = jest.fn().mockResolvedValue(null)
export const invalidateTradeImageUrl = jest.fn()
export const buildTradeMediaList = jest.fn().mockResolvedValue([])

export const mediaClient = {
  resolveImageUrl,
  resolveVideoUrl
}
