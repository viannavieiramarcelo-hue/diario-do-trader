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
  calculateReflectionIndex,
  calculateBreakevenR,
  calculatePlanAdherence,
  calculateEquityCurve,
  calculateEquityCurveInR,
  calculateTradeResult,
  calculateStreaks,
  calculateCalmarRatio,
  calculateStatsByField,
  calculateStatsByHour,
  calculateStatsByDayOfWeek,
  calculateStatsByDayHour,
  calculateAverageExcursions,
  calculateSharpeLikeR,
  buildBehavioralInsights,
  buildTimingInsights
} from '../math/index'

export function computeStatsData(filteredTrades = [], initialCapital = 0) {
  const expectancyR = calculateExpectancyInR(filteredTrades)
  const totalClosedTrades = filteredTrades.filter((t) => calculateTradeResult(t).isFechado).length
  const totalValidRTrades = expectancyR.tradesAnalisados
  const winRate = calculateWinRate(filteredTrades)

  let netResult = 0
  let totalGains = 0
  let totalLosses = 0

  for (const trade of filteredTrades) {
    const res = calculateTradeResult(trade)
    if (!res.isFechado) continue
    netResult += res.liquido
    if (res.liquido > 0) totalGains += res.liquido
    else if (res.liquido < 0) totalLosses += res.liquido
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
    statsByNotaExecucao: calculateStatsByField(filteredTrades, 'nota_execucao'),
    statsByContextoMercado: calculateStatsByField(filteredTrades, 'contexto_mercado'),
    directionalStats: calculateDirectionalStats(filteredTrades),
    riskIntegrity: calculateRiskIntegrity(filteredTrades),
    efficiencyIndex: calculateAverageEfficiency(filteredTrades),
    riskOfRuin: calculateRiskOfRuin(filteredTrades),
    reflectionIndex: calculateReflectionIndex(filteredTrades),
    breakevenR: calculateBreakevenR(filteredTrades),
    streaks: calculateStreaks(filteredTrades, winRate.percentage),
    calmarRatio: calculateCalmarRatio(filteredTrades, initialCapital),
    planAdherence: calculatePlanAdherence(filteredTrades),
    statsByHour: calculateStatsByHour(filteredTrades),
    statsByDayOfWeek: calculateStatsByDayOfWeek(filteredTrades),
    statsByDayHour: calculateStatsByDayHour(filteredTrades),
    averageExcursions: calculateAverageExcursions(filteredTrades),
    equityCurve: calculateEquityCurve(filteredTrades, initialCapital),
    equityCurveR: calculateEquityCurveInR(filteredTrades),
    netResult,
    totalGains,
    totalLosses,
    totalTrades: filteredTrades.length,
    totalClosedTrades,
    totalValidRTrades
  }

  calculatedStats.institutionalR = calculateSharpeLikeR(filteredTrades)
  calculatedStats.insightsBehavioral = buildBehavioralInsights(calculatedStats)
  calculatedStats.insightsTiming = buildTimingInsights(calculatedStats)

  return calculatedStats
}
