/**
 * Cálculo puro de métricas de performance — usado no main thread e no Web Worker.
 */

import {
  calculateWinRate,
  calculateProfitFactor,
  calculateMaxDrawdown,
  calculateRiskReturnRatio,
  calculateExpectancyInR,
  calculateSQN,
  calculateStatsBySetup,
  calculateDirectionalStats,
  calculateRiskIntegrity,
  calculateAverageEfficiency,
  calculateRiskOfRuin,
  calculateBreakevenR,
  calculatePlanAdherence,
  calculateEquityCurve,
  calculateEquityCurveInR,
  calculateTradeResult,
  calculateStreaks,
  calculateStatsByField,
  calculateStatsByHour,
  calculateStatsByDayOfWeek,
  buildBehavioralInsights
} from '../math/index'
import { computeDataCoverage } from './dataCoverage'
import { computeBehavioralMetrics } from './behavioralMetrics'

export function computeStatsData(filteredTrades = [], initialCapital = 0) {
  const expectancyR = calculateExpectancyInR(filteredTrades)
  const dataCoverage = computeDataCoverage(filteredTrades)
  const behavioralMetrics = computeBehavioralMetrics(filteredTrades)
  const totalClosedTrades = dataCoverage.closed
  const totalValidRTrades = expectancyR.tradesAnalisados
  const winRate = calculateWinRate(filteredTrades)

  let netResult = 0
  /** Soma dos P&L líquidos positivos (após custos e IRRF). */
  let netGains = 0
  /** Soma dos P&L líquidos negativos — valor negativo; netGains + netLosses = netResult. */
  let netLosses = 0
  const daysMap = new Map()

  for (const trade of filteredTrades) {
    const res = calculateTradeResult(trade)
    if (!res.isFechado) continue
    netResult += res.liquido
    if (res.liquido > 0) netGains += res.liquido
    else if (res.liquido < 0) netLosses += res.liquido

    if (trade.datetime_entrada) {
      const dateStr = trade.datetime_entrada.replace(' ', 'T')
      const day = dateStr.split('T')[0]
      daysMap.set(day, (daysMap.get(day) || 0) + res.liquido)
    }
  }

  const winningDays = { count: 0, totalPnl: 0 }
  const losingDays = { count: 0, totalPnl: 0 }
  const breakevenDays = { count: 0, totalPnl: 0 }

  for (const dailyPnl of daysMap.values()) {
    if (dailyPnl > 0.01) {
      winningDays.count++
      winningDays.totalPnl += dailyPnl
    } else if (dailyPnl < -0.01) {
      losingDays.count++
      losingDays.totalPnl += dailyPnl
    } else {
      breakevenDays.count++
      breakevenDays.totalPnl += dailyPnl
    }
  }

  const calculatedStats = {
    winRate,
    profitFactor: calculateProfitFactor(filteredTrades),
    maxDrawdown: calculateMaxDrawdown(filteredTrades, initialCapital),
    riskReturnRatio: calculateRiskReturnRatio(filteredTrades),
    expectancyR,
    sqn: calculateSQN(filteredTrades),
    statsBySetup: calculateStatsBySetup(filteredTrades),
    statsByEstadoEmocional: calculateStatsByField(filteredTrades, 'estado_emocional'),
    statsByContextoMercado: calculateStatsByField(filteredTrades, 'contexto_mercado'),
    statsByHour: calculateStatsByHour(filteredTrades),
    statsByDayOfWeek: calculateStatsByDayOfWeek(filteredTrades),
    directionalStats: calculateDirectionalStats(filteredTrades),
    riskIntegrity: calculateRiskIntegrity(filteredTrades),
    efficiencyIndex: calculateAverageEfficiency(filteredTrades),
    riskOfRuin: calculateRiskOfRuin(filteredTrades),
    breakevenR: calculateBreakevenR(filteredTrades),
    streaks: calculateStreaks(filteredTrades, winRate.percentage),
    planAdherence: calculatePlanAdherence(filteredTrades),
    equityCurve: calculateEquityCurve(filteredTrades, initialCapital),
    equityCurveR: calculateEquityCurveInR(filteredTrades),
    netResult,
    netGains,
    netLosses,
    totalTrades: filteredTrades.length,
    totalClosedTrades,
    totalValidRTrades,
    dataCoverage,
    behavioralMetrics,
    winningDays,
    losingDays,
    breakevenDays,
    totalDays: daysMap.size
  }

  calculatedStats.insightsBehavioral = buildBehavioralInsights(calculatedStats)

  return calculatedStats
}
