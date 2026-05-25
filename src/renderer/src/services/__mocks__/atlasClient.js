/** Mock Jest — atlasClient web stub. */
import { ok } from '../ipcResponse.js'

export const atlasClient = {
  analyzeTrade: () => ok({ atlas_analysis: 'mock' }),
  generateWeeklyReport: () => ok({ title: 'mock' }),
  chat: () => ok('mock')
}
