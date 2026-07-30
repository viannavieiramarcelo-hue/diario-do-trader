/**
 * Métricas comportamentais agregadas para o Cockpit (Fase 6).
 * - Duração média em gain / loss
 * - Fator Custo B3 = custos operacionais ÷ |resultado bruto| × 100
 */

import { calculateTradeResult } from '../math/tradeResult'
import { roundFloat, toSafeNumber } from '../math/core'

function parseTradeDate(value) {
  if (!value) return null
  const d = new Date(String(value).replace(' ', 'T'))
  return Number.isNaN(d.getTime()) ? null : d
}

/**
 * @param {number} ms
 * @returns {string|null} ex.: "12m 30s", "1h 5m"
 */
export function formatDurationMs(ms) {
  if (!Number.isFinite(ms) || ms < 0) return null
  const totalSec = Math.round(ms / 1000)
  const hours = Math.floor(totalSec / 3600)
  const minutes = Math.floor((totalSec % 3600) / 60)
  const seconds = totalSec % 60

  if (hours > 0) {
    return seconds > 0 || minutes > 0
      ? `${hours}h ${minutes}m`
      : `${hours}h`
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`
  }
  return `${seconds}s`
}

function averageDurationMs(trades) {
  let sum = 0
  let count = 0
  for (const trade of trades) {
    const start = parseTradeDate(trade.datetime_entrada)
    const end = parseTradeDate(trade.datetime_saida)
    if (!start || !end) continue
    const diff = end - start
    if (diff < 0) continue
    sum += diff
    count++
  }
  if (count === 0) return null
  return sum / count
}

/**
 * @param {Array<object>} trades
 * @returns {{
 *   durationGainMs: number|null,
 *   durationLossMs: number|null,
 *   durationGainLabel: string|null,
 *   durationLossLabel: string|null,
 *   durationGainSample: number,
 *   durationLossSample: number,
 *   costFactorPct: number|null,
 *   costFactorSample: number,
 *   totalCosts: number,
 *   totalAbsGross: number
 * }}
 */
export function computeBehavioralMetrics(trades = []) {
  const gains = []
  const losses = []
  let totalCosts = 0
  let totalAbsGross = 0
  let costFactorSample = 0

  for (const trade of trades) {
    const res = calculateTradeResult(trade)
    if (!res.isFechado) continue

    if (res.liquido > 0) gains.push(trade)
    else if (res.liquido < 0) losses.push(trade)

    const cost = Math.abs(toSafeNumber(trade.custo_operacional))
    const absGross = Math.abs(toSafeNumber(res.bruto))
    totalCosts += cost
    if (absGross > 0) {
      totalAbsGross += absGross
      costFactorSample++
    }
  }

  const durationGainMs = averageDurationMs(gains)
  const durationLossMs = averageDurationMs(losses)
  const costFactorPct =
    totalAbsGross > 0 ? roundFloat((totalCosts / totalAbsGross) * 100, 1) : null

  return {
    durationGainMs,
    durationLossMs,
    durationGainLabel: formatDurationMs(durationGainMs),
    durationLossLabel: formatDurationMs(durationLossMs),
    durationGainSample: gains.filter(
      (t) => parseTradeDate(t.datetime_entrada) && parseTradeDate(t.datetime_saida)
    ).length,
    durationLossSample: losses.filter(
      (t) => parseTradeDate(t.datetime_entrada) && parseTradeDate(t.datetime_saida)
    ).length,
    costFactorPct,
    costFactorSample,
    totalCosts: roundFloat(totalCosts),
    totalAbsGross: roundFloat(totalAbsGross)
  }
}
