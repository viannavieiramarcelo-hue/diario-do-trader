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

export async function fetchReviewTrade() {
  return ok({
    mentor_feedback: 'mock',
    coerencia: 'mock',
    regra_acionavel: 'mock',
    processo_nota: 7
  })
}

export const atlasService = {
  fetchAnalyzeTrade,
  fetchGenerateWeeklyReport,
  fetchAtlasChat,
  fetchReviewTrade
}
