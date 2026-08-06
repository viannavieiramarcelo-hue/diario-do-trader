/** Mock Jest — ATLAS sem Edge Functions. */

const ok = (data = null) => Promise.resolve({ success: true, data })

export const atlasClient = {
  analyzeTrade: jest.fn(() => ok({ atlas_analysis: 'mock' })),
  generateWeeklyReport: jest.fn(() => ok({ title: 'mock' })),
  chat: jest.fn(() => ok('mock')),
  reviewTrade: jest.fn(() =>
    ok({
      mentor_feedback: 'mock',
      coerencia: 'mock',
      regra_acionavel: 'mock',
      processo_nota: 7
    })
  ),
  transcribeAudio: jest.fn(() => ok({ transcript: 'mock transcript' }))
}
