/** Mock Jest — importação CSV sem Supabase/IPC. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const importClient = {
  selectCsv: () => ok({ useFileInput: true }),
  parseProfitCsv: emptyList,
  bulkCreate: ok
}
