/** Mock Jest — importação CSV sem Supabase. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const importClient = {
  parseProfitCsv: emptyList,
  bulkCreate: ok
}
