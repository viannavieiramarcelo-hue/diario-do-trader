/** Mock Jest — atlasService web stub. */

const ok = (data = null) => Promise.resolve({ success: true, data })

export async function fetchAnalyzeTrade() {
  return ok({ atlas_analysis: 'mock' })
}

export async function fetchGenerateWeeklyReport() {
  return ok({ title: 'mock' })
}

export async function fetchAtlasChat() {
  return ok('mock')
}

export const atlasService = {
  fetchAnalyzeTrade,
  fetchGenerateWeeklyReport,
  fetchAtlasChat
}
