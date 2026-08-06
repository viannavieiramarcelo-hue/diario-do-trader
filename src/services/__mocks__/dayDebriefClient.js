/** Mock Jest — debrief do dia sem Supabase. */

const ok = (data = null) => Promise.resolve({ success: true, data })
const emptyList = () => Promise.resolve({ success: true, data: [] })

export const getAllDayDebriefs = jest.fn(emptyList)
export const upsertDayDebriefNota = jest.fn(ok)
