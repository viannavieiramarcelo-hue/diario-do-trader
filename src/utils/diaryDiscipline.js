/**
 * Métricas de disciplina do Diário (cards + faixa de KPIs).
 *
 * Filosofia: o score mede PROCESSO, não resultado. Ele só avalia evidências
 * que existem no registro — trades puramente quantitativos (import CSV do
 * Profit) não são avaliados (score null) para não punir o registro automático.
 */

import { toSafeNumber, roundFloat } from './math/core'
import { calculateRMultiple } from './math/tradeResult'
import { normalizeSeguiuPlanoToForm } from '@shared/trade/seguiuPlano.js'
import { isMetricsOnlyTrade } from './tradeModalHelpers'

/** Tolerância de slippage ao avaliar "stop respeitado" (−1R vira −1.1R). */
const STOP_SLIPPAGE_TOLERANCE_R = -1.1

const hasText = (value) => typeof value === 'string' && value.trim() !== ''

/**
 * Pontuação de Disciplina (0–100) de um trade individual.
 *
 * Checklist ponderado (itens só entram quando são avaliáveis):
 *  - Seguiu o plano (40): apenas quando `seguiu_plano` foi informado.
 *  - Risco definido (20): stop ou risco planejado registrados antes.
 *  - Stop respeitado (20): apenas em perdas com R-múltiplo válido.
 *  - Trade revisado (20): narrativa de contexto/execução/aprendizado.
 *
 * @param {object} trade
 * @returns {{ score: number|null, evaluated: boolean, checks: Array<{id: string, label: string, weight: number, ok: boolean}> }}
 */
export function computeTradeDiscipline(trade) {
  if (!trade || isMetricsOnlyTrade(trade)) {
    return { score: null, evaluated: false, checks: [] }
  }

  const checks = []

  const plano = normalizeSeguiuPlanoToForm(trade.seguiu_plano)
  if (plano !== null) {
    checks.push({ id: 'plano', label: 'Seguiu o plano', weight: 40, ok: plano === 1 })
  }

  const riskDefined = Boolean(trade.preco_stop) || toSafeNumber(trade.risco_planejado_brl) > 0
  checks.push({ id: 'risco', label: 'Risco definido antes', weight: 20, ok: riskDefined })

  const rMultiple = calculateRMultiple(trade)
  if (rMultiple.isValid && rMultiple.value < 0) {
    checks.push({
      id: 'stop',
      label: 'Stop respeitado',
      weight: 20,
      ok: rMultiple.value >= STOP_SLIPPAGE_TOLERANCE_R
    })
  }

  const reviewed = [trade.contexto, trade.execucao, trade.aprendizado].some(hasText)
  checks.push({ id: 'revisao', label: 'Trade revisado', weight: 20, ok: reviewed })

  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0)
  const okWeight = checks.reduce((sum, c) => (c.ok ? sum + c.weight : sum), 0)
  const score = totalWeight > 0 ? Math.round((okWeight / totalWeight) * 100) : null

  return { score, evaluated: score !== null, checks }
}

/**
 * Tom visual do score (para classes CSS).
 * @param {number|null} score
 * @returns {'high'|'mid'|'low'|'none'}
 */
export function disciplineTone(score) {
  if (score == null) return 'none'
  if (score >= 80) return 'high'
  if (score >= 50) return 'mid'
  return 'low'
}

/**
 * Pontuação Média de Disciplina de uma lista de trades.
 * @param {object[]} trades
 * @returns {{ score: number|null, evaluated: number, total: number }}
 */
export function computeAverageDiscipline(trades) {
  const list = Array.isArray(trades) ? trades : []
  let sum = 0
  let evaluated = 0

  for (const trade of list) {
    const { score } = computeTradeDiscipline(trade)
    if (score != null) {
      sum += score
      evaluated++
    }
  }

  return {
    score: evaluated > 0 ? Math.round(sum / evaluated) : null,
    evaluated,
    total: list.length
  }
}

const formatRatio = (value) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })

/**
 * Relação Risco/Retorno do trade para exibição no card
 * (ex.: "R:R Plan 1:2.1 vs Exec +0.8 R").
 * Planejado vem de entrada/stop/alvo; realizado é o R-múltiplo do resultado.
 * `violated` marca perdas que estouraram o stop além da tolerância de slippage.
 *
 * @param {object} trade
 * @returns {{
 *   planned: { value: number, label: string }|null,
 *   realized: { value: number, label: string }|null,
 *   violated: boolean
 * }}
 */
export function getTradeRiskReward(trade) {
  if (!trade) return { planned: null, realized: null, violated: false }

  let planned = null
  if (trade.preco_stop && trade.preco_alvo && trade.preco_entrada) {
    const entrada = toSafeNumber(trade.preco_entrada)
    const risk = Math.abs(entrada - toSafeNumber(trade.preco_stop))
    if (risk > 0) {
      const ratio = roundFloat(Math.abs(toSafeNumber(trade.preco_alvo) - entrada) / risk, 1)
      planned = { value: ratio, label: `1:${formatRatio(ratio)}` }
    }
  }

  let realized = null
  const rMultiple = calculateRMultiple(trade)
  if (rMultiple.isValid) {
    const v = rMultiple.value
    realized = { value: v, label: `${v >= 0 ? '+' : '−'}${formatRatio(Math.abs(v))} R` }
  }

  const violated = realized != null && realized.value < STOP_SLIPPAGE_TOLERANCE_R

  return { planned, realized, violated }
}
