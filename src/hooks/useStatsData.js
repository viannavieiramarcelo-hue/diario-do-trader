import { useState, useEffect } from 'react'
import {
  calculateWinRate,
  calculateProfitFactor,
  calculateMaxDrawdown,
  calculateRiskReturnRatio,
  calculateExpectancyInR,
  calculateSQN,
  calculateRMultiple,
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
} from '../utils/math/index'

/**
 * Hook para calcular todas as métricas estatísticas
 * Processa trades e retorna todas as 15 métricas essenciais prontas para UI
 *
 * @param {Array} trades - Array de trades
 * @param {Object} dateFilter - Filtro de data { range, start, end }
 * @returns {Object} Todas as métricas calculadas
 */
export function useStatsData(trades = [], dateFilter, initialCapital = 0) {
  const [stats, setStats] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsLoading(true)

    // Aplica filtro de data se fornecido
    let filteredTrades = trades

    if (dateFilter) {
      const { range, start, end } = dateFilter

      filteredTrades = trades.filter((trade) => {
        // Use datetime_entrada with proper ISO format parsing
        const dateTimeStr = (trade.datetime_entrada || '').replace(' ', 'T')
        if (!dateTimeStr) return true // Include trades without date

        const tradeDate = new Date(dateTimeStr)
        if (isNaN(tradeDate.getTime())) return true // Include invalid dates

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        switch (range) {
          case 'today': {
            const tradeDateOnly = new Date(tradeDate)
            tradeDateOnly.setHours(0, 0, 0, 0)
            return tradeDateOnly.getTime() === today.getTime()
          }

          case 'week': {
            // Início da semana atual (domingo)
            const startOfWeek = new Date(today)
            const dayOfWeek = today.getDay() // 0 = domingo
            startOfWeek.setDate(today.getDate() - dayOfWeek)
            startOfWeek.setHours(0, 0, 0, 0)
            return tradeDate >= startOfWeek
          }

          case 'month': {
            // Início do mês atual (dia 1)
            const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
            startOfMonth.setHours(0, 0, 0, 0)
            return tradeDate >= startOfMonth
          }

          case 'custom': {
            if (start && end) {
              const startDate = new Date(start)
              const endDate = new Date(end)
              endDate.setHours(23, 59, 59, 999) // Include entire end day
              return tradeDate >= startDate && tradeDate <= endDate
            }
            if (start) {
              return tradeDate >= new Date(start)
            }
            if (end) {
              const endDate = new Date(end)
              endDate.setHours(23, 59, 59, 999)
              return tradeDate <= endDate
            }
            return true
          }

          default:
            return true
        }
      })
    }

    const expectancyR = calculateExpectancyInR(filteredTrades)
    const totalClosedTrades = filteredTrades.filter((t) => calculateTradeResult(t).isFechado).length
    const totalValidRTrades = expectancyR.tradesAnalisados

    // Calcula todas as métricas
    const calculatedStats = {
      // 1. Win Rate
      winRate: calculateWinRate(filteredTrades),

      // 2. Profit Factor
      profitFactor: calculateProfitFactor(filteredTrades),

      // 3. Max Drawdown
      maxDrawdown: calculateMaxDrawdown(filteredTrades, initialCapital),

      // 4. Risk/Return Ratio (Payoff Ratio)
      riskReturnRatio: calculateRiskReturnRatio(filteredTrades),

      // 5. Expectancy em R
      expectancyR,

      // 6. SQN (System Quality Number)
      sqn: calculateSQN(filteredTrades),

      // 7. R-Multiple (individual trades - fornece função para calcular)
      calculateRMultipleForTrade: calculateRMultiple,

      // 8. Stats by Setup
      statsBySetup: calculateStatsBySetup(filteredTrades),

      // 8b. Behavioral Stats
      statsByEstadoEmocional: calculateStatsByField(filteredTrades, 'estado_emocional'),
      statsByNotaExecucao: calculateStatsByField(filteredTrades, 'nota_execucao'),
      statsByContextoMercado: calculateStatsByField(filteredTrades, 'contexto_mercado'),

      // 9. Directional Stats
      directionalStats: calculateDirectionalStats(filteredTrades),

      // 10. Risk Integrity
      riskIntegrity: calculateRiskIntegrity(filteredTrades),

      // 11. Efficiency Index
      efficiencyIndex: calculateAverageEfficiency(filteredTrades),

      // 12. Risk of Ruin
      riskOfRuin: calculateRiskOfRuin(filteredTrades),

      // 14. Reflection Index
      reflectionIndex: calculateReflectionIndex(filteredTrades),

      // 15. Breakeven R
      breakevenR: calculateBreakevenR(filteredTrades),

      // 16. Streaks (Sequência de Ganhos/Perdas)
      streaks: calculateStreaks(filteredTrades, calculateWinRate(filteredTrades).percentage),

      // 17. Calmar Ratio (retorno anualizado / max drawdown)
      calmarRatio: calculateCalmarRatio(filteredTrades, initialCapital),

      // 18. Plan Adherence (Aderência ao Plano)
      planAdherence: calculatePlanAdherence(filteredTrades),

      // 19. Timing Stats
      statsByHour: calculateStatsByHour(filteredTrades),
      statsByDayOfWeek: calculateStatsByDayOfWeek(filteredTrades),
      statsByDayHour: calculateStatsByDayHour(filteredTrades),

      // 20. Average Excursions (MFE/MAE)
      averageExcursions: calculateAverageExcursions(filteredTrades),

      // Extras
      equityCurve: calculateEquityCurve(filteredTrades, initialCapital),
      equityCurveR: calculateEquityCurveInR(filteredTrades),
      netResult: filteredTrades.reduce((acc, trade) => {
        const res = calculateTradeResult(trade)
        return res.isFechado ? acc + res.liquido : acc
      }, 0),
      totalGains: filteredTrades.reduce((acc, trade) => {
        const res = calculateTradeResult(trade)
        return res.isFechado && res.liquido > 0 ? acc + res.liquido : acc
      }, 0),
      totalLosses: filteredTrades.reduce((acc, trade) => {
        const res = calculateTradeResult(trade)
        return res.isFechado && res.liquido < 0 ? acc + res.liquido : acc
      }, 0),
      totalTrades: filteredTrades.length,
      totalClosedTrades,
      totalValidRTrades
    }

    calculatedStats.institutionalR = calculateSharpeLikeR(filteredTrades)
    calculatedStats.insightsBehavioral = buildBehavioralInsights(calculatedStats)
    calculatedStats.insightsTiming = buildTimingInsights(calculatedStats)

    setStats(calculatedStats)
    setIsLoading(false)
  }, [trades, dateFilter, initialCapital])

  return { stats, isLoading }
}
