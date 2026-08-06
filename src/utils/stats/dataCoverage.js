/**
 * Cobertura de campos opcionais nos trades fechados.
 *
 * Filosofia (risco): métricas que dependem de stop/plano/setup só são
 * confiáveis se a base for representativa — e, sobretudo, se os registros
 * RECENTES ainda tiverem o dado. Se o trader começar bem e depois só
 * registrar execução quantitativa, a métrica é pausada para não distorcer.
 */

import { calculateTradeResult } from '../math/tradeResult'

/** @deprecated Preferir COVERAGE_POLICIES[key].globalMinPct */
export const MIN_DATA_COVERAGE = 0.75

/**
 * Máx. de incompletos consecutivos no fim da amostra (trailing gap).
 * O 5º trade seguido sem o campo pausa a métrica.
 * @deprecated Preferir COVERAGE_POLICIES[key].maxTrailingMissing
 */
export const MAX_MISSING_OPTIONAL_DATA = 4

/**
 * Limiar de trades sem categoria ≈ cobertura insuficiente (Next Actions).
 * Mantido alinhado a ~1 − cobertura global típica de setup/plano.
 */
export const UNCATEGORIZED_THRESHOLD = 0.3

/** Tamanho máximo da série recente persistida no objeto de cobertura. */
export const RECENT_SERIES_CAP = 20

/**
 * Políticas por campo — calibradas para integridade da métrica.
 *
 * - globalMinPct: piso no histórico do recorte
 * - recentWindow / recentMinPct: integridade da cauda (anti-drift)
 * - maxTrailingMissing: buraco consecutivo no fim da série
 *
 * @type {Record<string, { globalMinPct: number, recentWindow: number, recentMinPct: number, maxTrailingMissing: number }>}
 */
export const COVERAGE_POLICIES = {
  /** Expectativa em R, ruína, curva em R — sem stop o R é ficção. */
  stop: {
    globalMinPct: 0.75,
    recentWindow: 20,
    recentMinPct: 0.8,
    maxTrailingMissing: 4
  },
  /** Eficiência / ações que dependem de alvo. */
  target: {
    globalMinPct: 0.7,
    recentWindow: 20,
    recentMinPct: 0.75,
    maxTrailingMissing: 4
  },
  /** Aderência ao plano — comportamento atual importa mais que o passado. */
  plan: {
    globalMinPct: 0.7,
    recentWindow: 15,
    recentMinPct: 0.75,
    maxTrailingMissing: 4
  },
  /** Ranking por setup. */
  setup: {
    globalMinPct: 0.7,
    recentWindow: 20,
    recentMinPct: 0.75,
    maxTrailingMissing: 4
  },
  /** Insights emocionais. */
  emotion: {
    globalMinPct: 0.65,
    recentWindow: 20,
    recentMinPct: 0.7,
    maxTrailingMissing: 5
  },
  /** Insights de contexto de mercado. */
  marketContext: {
    globalMinPct: 0.65,
    recentWindow: 20,
    recentMinPct: 0.7,
    maxTrailingMissing: 5
  }
}

const COVERAGE_KEYS = Object.keys(COVERAGE_POLICIES)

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

function hasSetup(trade) {
  return hasFilledText(trade.setup)
}

function hasEmotion(trade) {
  return hasFilledText(trade.estado_emocional)
}

function hasMarketContext(trade) {
  return hasFilledText(trade.contexto_mercado)
}

const HAS_FIELD = {
  stop: hasStop,
  target: hasTarget,
  plan: hasPlan,
  setup: hasSetup,
  emotion: hasEmotion,
  marketContext: hasMarketContext
}

function pct(count, total) {
  if (total <= 0) return 0
  return count / total
}

function tradeTimeMs(trade) {
  const raw = trade?.datetime_saida || trade?.datetime_entrada
  if (!raw) return 0
  const parsed = Date.parse(String(raw).replace(' ', 'T'))
  return Number.isFinite(parsed) ? parsed : 0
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
 * @property {Record<CoverageKey, boolean[]>} recentSeries
 * @property {Record<CoverageKey, number>} trailingMissing
 * @property {number} minCoverage
 * @property {number} maxMissing
 */

/**
 * Calcula cobertura global + série recente + trailing gap.
 *
 * @param {Array<object>} trades
 * @returns {DataCoverage}
 */
export function computeDataCoverage(trades = []) {
  const closedTrades = []
  for (const trade of trades) {
    if (!calculateTradeResult(trade).isFechado) continue
    closedTrades.push(trade)
  }
  closedTrades.sort((a, b) => tradeTimeMs(a) - tradeTimeMs(b))

  let withStop = 0
  let withTarget = 0
  let withPlan = 0
  let withSetup = 0
  let withEmotion = 0
  let withMarketContext = 0

  const flags = {
    stop: [],
    target: [],
    plan: [],
    setup: [],
    emotion: [],
    marketContext: []
  }

  for (const trade of closedTrades) {
    const stop = hasStop(trade)
    const target = hasTarget(trade)
    const plan = hasPlan(trade)
    const setup = hasSetup(trade)
    const emotion = hasEmotion(trade)
    const marketContext = hasMarketContext(trade)

    if (stop) withStop++
    if (target) withTarget++
    if (plan) withPlan++
    if (setup) withSetup++
    if (emotion) withEmotion++
    if (marketContext) withMarketContext++

    flags.stop.push(stop)
    flags.target.push(target)
    flags.plan.push(plan)
    flags.setup.push(setup)
    flags.emotion.push(emotion)
    flags.marketContext.push(marketContext)
  }

  const closed = closedTrades.length
  const recentSeries = {}
  const trailingMissing = {}

  for (const key of COVERAGE_KEYS) {
    const series = flags[key]
    recentSeries[key] = series.slice(-RECENT_SERIES_CAP)
    let trailing = 0
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i]) break
      trailing++
    }
    trailingMissing[key] = trailing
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
    recentSeries,
    trailingMissing,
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

const FIELD_LABEL_BY_KEY = {
  stop: 'stop',
  target: 'stop e alvo',
  plan: 'aderência ao plano (seguiu o plano)',
  setup: 'setup',
  emotion: 'estado emocional',
  marketContext: 'contexto de mercado'
}

const FIELD_SHORT_LABEL_BY_KEY = {
  stop: 'stop',
  target: 'alvo',
  plan: 'plano',
  setup: 'setup',
  emotion: 'emoção',
  marketContext: 'contexto'
}

/** Campos do sinal comportamental — CTA aponta para o caminho rápido (~10s). */
const QUICK_SIGNAL_KEYS = new Set(['plan', 'setup', 'emotion', 'marketContext'])

const CTA_FIELD_HINT = {
  stop: 'Preencha o stop nos trades incompletos do Diário',
  target: 'Preencha stop e alvo nos trades incompletos do Diário',
  plan: 'No Diário, use «Completar em 10s» e marque se seguiu o plano',
  setup: 'No Diário, use «Completar em 10s» e nomeie o setup',
  emotion: 'No Diário, use «Completar em 10s» e marque a emoção',
  marketContext: 'No Diário, use «Completar em 10s» e marque o contexto de mercado'
}

function ctaLabelForKey(key) {
  return QUICK_SIGNAL_KEYS.has(key) ? 'Completar em 10s' : 'Completar no Diário'
}

/**
 * Quantos trades com o campo ainda faltam para atingir o piso global.
 * @param {DataCoverage} coverage
 * @param {CoverageKey} key
 * @param {number} globalMinPct
 */
function remainingToGlobalMin(coverage, key, globalMinPct) {
  const closed = coverage.closed || 0
  if (closed <= 0) return 0
  const withCount = coverage[COUNT_BY_KEY[key]] ?? 0
  const needCount = Math.ceil(globalMinPct * closed)
  return Math.max(0, needCount - withCount)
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
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @returns {number} percentual 0–100 arredondado
 */
export function coveragePercent(coverage, key) {
  if (!coverage) return 0
  const value = coverage[PCT_BY_KEY[key]]
  if (!Number.isFinite(value)) return 0
  return Math.round(value * 100)
}

function recentSliceStats(coverage, key, windowSize) {
  const series = coverage?.recentSeries?.[key]
  if (!Array.isArray(series) || series.length === 0) {
    return { size: 0, withCount: 0, missing: 0, pct: 0 }
  }
  const slice = series.slice(-Math.max(1, windowSize))
  const withCount = slice.reduce((sum, flag) => sum + (flag ? 1 : 0), 0)
  const size = slice.length
  return {
    size,
    withCount,
    missing: size - withCount,
    pct: pct(withCount, size)
  }
}

/**
 * Avalia se a cobertura permite liberar a métrica + copy de UX.
 *
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @param {string} [metricLabel]
 * @returns {{
 *   ok: boolean,
 *   code: 'ok'|'no_sample'|'global_low'|'recent_drift'|'trailing_gap',
 *   key: CoverageKey|string,
 *   fieldLabel: string,
 *   fieldShort: string,
 *   globalPct: number,
 *   recentPct: number,
 *   recentWindow: number,
 *   missing: number,
 *   recentMissing: number,
 *   trailingMissing: number,
 *   title: string,
 *   reason: string,
 *   ctaLabel: string,
 *   ctaHint: string,
 *   pendingLabel: string
 * }}
 */
export function evaluateCoverage(coverage, key, metricLabel = 'esta métrica') {
  const fieldLabel = FIELD_LABEL_BY_KEY[key] || 'os dados necessários'
  const fieldShort = FIELD_SHORT_LABEL_BY_KEY[key] || 'dado'
  const policy = COVERAGE_POLICIES[key] || COVERAGE_POLICIES.stop
  const ctaHint = CTA_FIELD_HINT[key] || 'Complete os registros no Diário'
  const base = {
    key,
    fieldLabel,
    fieldShort,
    globalPct: coveragePercent(coverage, key),
    recentPct: 0,
    recentWindow: policy.recentWindow,
    missing: missingCount(coverage, key),
    recentMissing: 0,
    trailingMissing: coverage?.trailingMissing?.[key] ?? 0,
    ctaLabel: ctaLabelForKey(key),
    ctaHint
  }

  if (!coverage || coverage.closed <= 0 || !COVERAGE_KEYS.includes(key)) {
    return {
      ...base,
      ok: false,
      code: 'no_sample',
      title: `${metricLabel} aguardando dados`,
      reason: `Assim que houver trades fechados com ${fieldLabel}, ${metricLabel} entra no ar.`,
      pendingLabel: `Sem ${fieldShort}`
    }
  }

  const recent = recentSliceStats(coverage, key, policy.recentWindow)
  base.recentPct = Math.round(recent.pct * 100)
  base.recentWindow = recent.size
  base.recentMissing = recent.missing
  base.trailingMissing = coverage.trailingMissing?.[key] ?? 0

  const globalPct = coverage[PCT_BY_KEY[key]] ?? 0
  const trailing = base.trailingMissing

  if (trailing > policy.maxTrailingMissing) {
    const unlockHint =
      trailing - policy.maxTrailingMissing === 1
        ? `1 trade recente com ${fieldShort}`
        : `${trailing - policy.maxTrailingMissing} trades recentes com ${fieldShort}`
    return {
      ...base,
      ok: false,
      code: 'trailing_gap',
      title: `${metricLabel} pausada`,
      reason: `Os últimos ${trailing} trades fechados estão sem ${fieldLabel}. Marque ${unlockHint} para destravar ${metricLabel} com amostra confiável.`,
      pendingLabel: `Faltam ${trailing - policy.maxTrailingMissing} recentes com ${fieldShort}`,
      ctaHint: `${ctaHint} — priorize os mais recentes`
    }
  }

  if (recent.size >= Math.min(8, policy.recentWindow) && recent.pct < policy.recentMinPct) {
    const needPct = Math.round(policy.recentMinPct * 100)
    const needInWindow = Math.ceil(policy.recentMinPct * recent.size)
    const remainingRecent = Math.max(0, needInWindow - recent.withCount)
    return {
      ...base,
      ok: false,
      code: 'recent_drift',
      title: `${metricLabel} pausada`,
      reason: `Nos últimos ${recent.size} trades, ${base.recentPct}% têm ${fieldLabel} (meta ${needPct}%). Mais ${remainingRecent} com ${fieldShort} nos recentes destravam ${metricLabel}.`,
      pendingLabel:
        remainingRecent > 0
          ? `+${remainingRecent} recentes com ${fieldShort}`
          : `${recent.missing} recentes sem ${fieldShort}`
    }
  }

  if (globalPct < policy.globalMinPct) {
    const needPct = Math.round(policy.globalMinPct * 100)
    const remaining = remainingToGlobalMin(coverage, key, policy.globalMinPct)
    return {
      ...base,
      ok: false,
      code: 'global_low',
      title: `${metricLabel} pausada`,
      reason: `${base.globalPct}% dos trades fechados têm ${fieldLabel} (meta ${needPct}%). Faltam ${remaining} com ${fieldShort} para destravar ${metricLabel}.`,
      pendingLabel:
        remaining > 0 ? `+${remaining} com ${fieldShort}` : `${base.missing} sem ${fieldShort}`
    }
  }

  return {
    ...base,
    ok: true,
    code: 'ok',
    title: metricLabel,
    reason: '',
    pendingLabel: ''
  }
}

/**
 * Cobertura ok se passar nos gates global + recente + trailing.
 *
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @returns {boolean}
 */
export function meetsCoverage(coverage, key) {
  return evaluateCoverage(coverage, key).ok
}

/**
 * Texto curto no valor bloqueado por cobertura.
 *
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @returns {string}
 */
export function coveragePendingLabel(coverage, key) {
  return evaluateCoverage(coverage, key).pendingLabel
}

/**
 * Mensagem pedindo completar registros quando a cobertura falha.
 *
 * @param {DataCoverage|null|undefined} coverage
 * @param {CoverageKey} key
 * @param {string} [metricLabel]
 * @returns {string}
 */
export function coverageBlockedMessage(coverage, key, metricLabel = 'esta métrica') {
  return evaluateCoverage(coverage, key, metricLabel).reason
}

/** Exposto para testes / introspecção. */
export const __coverageInternals = { HAS_FIELD, tradeTimeMs, recentSliceStats }
