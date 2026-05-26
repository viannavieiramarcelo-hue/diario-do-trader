/**
 * Código compartilhado entre frontend web e Edge Functions Supabase.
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
export { prepareProfitCsvTradesForInsert, stripImportMeta } from './import/profitCsvBulk.js'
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
export {
  ATLAS_DAILY_TIMEZONE,
  ATLAS_FIELD_LIMITS,
  ATLAS_GEMINI_KEY_PREF,
  ATLAS_MODEL,
  ATLAS_SETUP_VOCAB_KEY
} from './atlas/constants.js'
export {
  ANALYZE_TRADE_RESPONSE_SCHEMA,
  WEEKLY_REPORT_RESPONSE_SCHEMA
} from './atlas/schemas.js'
export {
  buildAnalyzeTradePrompt,
  buildChatSystemInstruction,
  buildWeeklyReportPrompt,
  CHAT_MODEL_ACK
} from './atlas/prompts.js'
export {
  buildDailyContextBlock,
  buildSetupStandardizationBlock,
  mergeSetupIntoVocabulary,
  stripAtlasInternalFields
} from './atlas/setupMemory.js'
export { truncateAtlasField } from './atlas/truncate.js'
