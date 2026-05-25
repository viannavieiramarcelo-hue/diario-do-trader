export function truncateAtlasField(text: string | null | undefined, maxLen: number): string {
  if (!text || text.length <= maxLen) return text || ''

  const cut = text.slice(0, maxLen)
  const lastSentence = Math.max(
    cut.lastIndexOf('. '),
    cut.lastIndexOf('.\n'),
    cut.lastIndexOf('! '),
    cut.lastIndexOf('? ')
  )
  if (lastSentence > maxLen * 0.6) {
    return cut.slice(0, lastSentence + 1).trimEnd()
  }

  const lastSpace = cut.lastIndexOf(' ')
  if (lastSpace > maxLen * 0.75) {
    return `${cut.slice(0, lastSpace).trimEnd()}…`
  }

  return `${cut.trimEnd()}…`
}
