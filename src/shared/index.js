/**
 * Código compartilhado entre Electron (main) e Web (renderer).
 * Sem dependências de Electron, SQLite ou filesystem.
 */

export { validateTrade, validateTradeId } from './validation/tradeValidator.js'
export {
  normalizeSeguiuPlanoToForm,
  normalizeSeguiuPlanoToDb,
  isSeguiuPlanoSim,
  isSeguiuPlanoNao
} from './trade/seguiuPlano.js'
export {
  decodeLatin1,
  parseBrNumber,
  parseBrDateTime,
  inferTickFromAsset,
  parseProfitCsv
} from './import/profitCsvParser.js'
export {
  buildTradeDuplicateKey,
  annotateDuplicatesWithKeys,
  duplicateKeysFromRows
} from './import/profitCsvDuplicates.js'
export {
  DAY_TRADE_IRRF_RATE,
  round2,
  toLocalDateKey,
  extractDateKeyFromTrade,
  isDayTrade,
  tradeLiquidoFiscal,
  sumDayLiquidoFiscal,
  calculateDayIrrfFromNet,
  allocateDayIrrf
} from './fiscal/pregaoFiscalCore.js'
