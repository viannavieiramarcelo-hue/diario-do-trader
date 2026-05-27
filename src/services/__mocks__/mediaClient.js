/** Mock Jest — URLs de mídia sem Storage. */

export const resolveImageUrl = jest.fn().mockResolvedValue(null)
export const resolveVideoUrl = jest.fn().mockResolvedValue(null)
export const buildTradeMediaList = jest.fn().mockResolvedValue([])

export const mediaClient = {
  resolveImageUrl,
  resolveVideoUrl
}
