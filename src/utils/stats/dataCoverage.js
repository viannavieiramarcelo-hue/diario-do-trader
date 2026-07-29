/**
 * Cobertura de campos opcionais nos trades fechados.
 * Métricas que dependem desses campos só devem ser liberadas quando
 * a base fechada tem o dado preenchido de forma representativa.
 */

import { calculateTradeResult } from '../math/tradeResult'

/** Fração mínima de trades fechados com o campo exigido (70%). */
export const MIN_DATA_COVERAGE = 0.7

/**
 * Máximo de trades fechados sem o campo exigido.
 * A partir do 5º incompleto a métrica é bloqueada.
 */
export const MAX_MISSING_OPTIONAL_DATA = 4

/**
 * Limiar de trades sem categoria ≈ cobertura insuficiente.
 * Deve permanecer igual a `1 - MIN_DATA_COVERAGE` (literal evita float IEEE).
 */
export const UNCATEGORIZED_THRESHOLD = 0.3

const COVERAGE_KEYS = ['stop', 'target', 'plan', 'setup', 'emotion', 'marketContext']

function hasFilledText(value) {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

function hasStop(trade) {
  return hasFilledText(trade.preco_stop)
}

function hasTarget(trade) {
  return hasStop(trade) && hasFilledText(trade.preco_alvo)
}

function hasPlan(trade) {
  return trade.seguiu_plano !== null && trade.seguiu_plano !== undefined
}

function pct(count, closed) {
  if (closed <= 0) return 0
  return count / closed
}

/**
 * @typedef {'stop'|'target'|'plan'|'setup'|'emotion'|'marketContext'} CoverageKey
 */

/**
 * @typedef {object} DataCoverage
 * @property {number} closed
 * @property {number} withStop
 * @property {number} withTarget
 * @property {number} withPlan
 * @property {number} withSetup
 * @property {number} withEmotion
 * @property {number} withMarketContext
 * @property {number} pctStop
 * @property {number} pctTarget
 * @property {number} pctPlan
 * @property {number} pctSetup
 * @property {number} pctEmotion
 * @property {number} pctMarketContext
 * @property {number} minCoverage
 * @property {number} maxMissing
 */

/**
 * Calcula cobertura de campos opcionais sobre trades fechados.
 *
 * @param {Array<object>} trades
 * @returns {DataCoverage}
 */
export function computeDataCoverage(trades = []) {
  let closed = 0
  let withStop = 0
  let withTarget = 0
  let withPlan = 0
  let withSetup = 0
  let withEmotion = 0
  let withMarketContext = 0

  for (const trade of trades) {
    if (!calculateTradeResult(trade).isFechado) continue
    closed++
    if (hasStop(trade)) withStop++
    if (hasTarget(trade)) withTarget++
    if (hasPlan(trade)) withPlan++
    if (hasFilledText(trade.setup)) withSetup++
    if (hasFilledText(trade.estado_emocional)) withEmotion++
    if (hasFilledText(trade.contexto_mercado)) withMarketContext++
  }

  return {
    closed,
    withStop,
    withTarget,
    withPlan,
    withSetup,
    withEmotion,
    withMarketContext,
    pctStop: pct(withStop, closed),
    pctTarget: pct(withTarget, closed),
    pctPlan: pct(withPlan, closed),
    pctSetup: pct(withSetup, closed),
    pctEmotion: pct(withEmotion, closed),
    pctMarketContext: pct(withMarketContext, closed),
    minCoverage: MIN_DATA_COVERAGE,
    maxMissing: MAX_MISSING_OPTIONAL_DATA
  }
}

const COUNT_BY_KEY = {
  stop: 'withStop',
  target: 'withTarget',
  plan: 'withPlan',
  setup: 'withSetup',
  emotion: 'withEmotion',
  marketContext: 'withMarketContext'
}

const PCT_BY_KEY = {
  stop: 'pctStop',
  target: 'pctTarget',
  plan: 'pctPlan',
  setup: 'pctSetup',
  emotion: 'pctEmotion',
  marketContext: 'pctMarketContext'
}

/**
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @returns {number}
 */
export function missingCount(coverage, key) {
  if (!coverage || coverage.closed <= 0 || !COVERAGE_KEYS.includes(key)) return 0
  const withCount = coverage[COUNT_BY_KEY[key]] ?? 0
  return Math.max(0, coverage.closed - withCount)
}

/**
 * Cobertura ok se: % com dado ≥ 70% E incompletos ≤ 4 (o 5º bloqueia).
 *
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @returns {boolean}
 */
export function meetsCoverage(coverage, key) {
  if (!coverage || coverage.closed <= 0) return false
  if (!COVERAGE_KEYS.includes(key)) return false

  const withCount = coverage[COUNT_BY_KEY[key]] ?? 0
  const missing = coverage.closed - withCount
  const maxMissing = coverage.maxMissing ?? MAX_MISSING_OPTIONAL_DATA
  if (missing > maxMissing) return false

  const pctKey = PCT_BY_KEY[key]
  const value = coverage[pctKey]
  const threshold = coverage.minCoverage ?? MIN_DATA_COVERAGE
  return Number.isFinite(value) && value >= threshold
}

/**
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @returns {number} percentual 0–100 arredondado
 */
export function coveragePercent(coverage, key) {
  if (!coverage) return 0
  const pctKey = PCT_BY_KEY[key]
  const value = coverage[pctKey]
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 100)
}

const FIELD_LABEL_BY_KEY = {
  stop: 'stop',
  target: 'stop e alvo',
  plan: 'aderência ao plano (seguiu o plano)',
  setup: 'setup',
  emotion: 'estado emocional',
  marketContext: 'contexto de mercado'
}

/**
 * Mensagem pedindo completar registros quando a cobertura falha.
 *
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @param {string} [metricLabel] - ex.: "esta métrica", "a curva em R"
 * @returns {string}
 */
export function coverageBlockedMessage(coverage, key, metricLabel = 'esta métrica') {
  const fieldLabel = FIELD_LABEL_BY_KEY[key] || 'os dados necessários'
  const missing = missingCount(coverage, key)
  const maxMissing = coverage?.maxMissing ?? MAX_MISSING_OPTIONAL_DATA

  if (missing > maxMissing) {
    return `Há ${missing} trades fechados sem ${fieldLabel} (máx. ${maxMissing}). Complete os registros no Diário para ${metricLabel} fazer sentido.`
  }

  const pct = coveragePercent(coverage, key)
  const minPct = Math.round((coverage?.minCoverage ?? MIN_DATA_COVERAGE) * 100)
  return `Só ${pct}% dos trades fechados têm ${fieldLabel} preenchido (mín. ${minPct}%). Complete os registros no Diário para ${metricLabel} fazer sentido.`
}
