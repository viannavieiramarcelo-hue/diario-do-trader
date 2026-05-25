/**
 * Wrapper Electron: parse em disco + re-export do parser compartilhado.
 */
import { readFile } from 'fs/promises'
import { parseProfitCsv } from '@shared/import/profitCsvParser.js'

export {
  decodeLatin1,
  parseBrNumber,
  parseBrDateTime,
  inferTickFromAsset,
  parseProfitCsv
} from '@shared/import/profitCsvParser.js'

export async function parseProfitCsvFile(filePath) {
  const buffer = await readFile(filePath)
  return parseProfitCsv(buffer)
}
