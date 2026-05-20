/**
 * Consolidação fiscal por pregão (Day Trade no mesmo dia).
 * IRRF = 1% × max(0, Σ líquido fiscal dos day trades fechados do dia).
 */

import { calculateTradeResult } from './tradeResult'
import { isDayTrade } from './fiscal'
import { roundFloat } from './core'
import { DAY_TRADE_IRRF_RATE } from './fiscal'

/**
 * @param {object[]} trades
 * @returns {object[]} Day trades fechados
 */
export function getClosedDayTradesForFiscal(trades) {
  if (!trades?.length) return []
  return trades.filter((trade) => {
    if (!isDayTrade(trade)) return false
    return calculateTradeResult(trade).isFechado
  })
}

/**
 * Soma do líquido fiscal (bruto − custo, sem IRRF) dos day trades do dia.
 * @param {object[]} trades - trades do mesmo dia
 * @returns {number}
 */
export function sumDayLiquidoFiscal(trades) {
  let total = 0
  for (const trade of getClosedDayTradesForFiscal(trades)) {
    total += calculateTradeResult(trade).liquidoFiscal
  }
  return roundFloat(total)
}

/**
 * IRRF automático do pregão.
 * @param {number} liquidoFiscalDia
 * @returns {number}
 */
export function calculateDayIrrfFromNet(liquidoFiscalDia) {
  const net = parseFloat(liquidoFiscalDia) || 0
  if (net <= 0) return 0
  return roundFloat(net * DAY_TRADE_IRRF_RATE, 2)
}

/**
 * @param {object[]} trades
 * @returns {{ liquidoFiscalDia: number, irrfAuto: number, dayTradeCount: number }}
 */
export function computeDayFiscalAuto(trades) {
  const liquidoFiscalDia = sumDayLiquidoFiscal(trades)
  const dayTradeCount = getClosedDayTradesForFiscal(trades).length
  return {
    liquidoFiscalDia,
    irrfAuto: calculateDayIrrfFromNet(liquidoFiscalDia),
    dayTradeCount
  }
}

/**
 * Rateia IRRF do dia entre trades com liquidoFiscal > 0.
 * @param {object[]} trades
 * @param {number} irrfDia
 * @returns {Map<number, number>} tradeId → irrf
 */
export function allocateDayIrrfToTrades(trades, irrfDia) {
  const allocations = new Map()
  const eligible = getClosedDayTradesForFiscal(trades).map((trade) => ({
    trade,
    lf: calculateTradeResult(trade).liquidoFiscal
  }))

  const positiveSum = eligible
    .filter((x) => x.lf > 0)
    .reduce((sum, x) => sum + x.lf, 0)

  let assigned = 0
  const positiveRows = eligible.filter((x) => x.lf > 0)

  positiveRows.forEach((row, index) => {
    const id = row.trade.id
    if (id == null) return
    let share = 0
    if (positiveSum > 0) {
      if (index === positiveRows.length - 1) {
        share = roundFloat(Math.max(0, irrfDia - assigned), 2)
      } else {
        share = roundFloat((irrfDia * row.lf) / positiveSum, 2)
        assigned = roundFloat(assigned + share, 2)
      }
    }
    allocations.set(id, share)
  })

  for (const { trade } of eligible) {
    const id = trade.id
    if (id == null) continue
    if (!allocations.has(id)) allocations.set(id, 0)
  }

  return allocations
}

/**
 * Resolve IRRF exibido (auto ou override manual do pregão).
 * @param {object} params
 * @param {object[]} params.trades
 * @param {{ irrf_retido?: number, irrf_manual_override?: boolean|number }|null} params.pregaoRow
 */
export function resolveDayIrrfDisplay({ trades, pregaoRow }) {
  const { liquidoFiscalDia, irrfAuto, dayTradeCount } = computeDayFiscalAuto(trades)
  const manual =
    pregaoRow?.irrf_manual_override === 1 ||
    pregaoRow?.irrf_manual_override === true
  const irrf = manual ? roundFloat(parseFloat(pregaoRow?.irrf_retido) || 0, 2) : irrfAuto

  return {
    liquidoFiscalDia,
    irrfAuto,
    irrf,
    dayTradeCount,
    isManual: manual
  }
}
