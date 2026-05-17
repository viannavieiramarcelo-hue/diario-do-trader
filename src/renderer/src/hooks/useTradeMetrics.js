import { useMemo } from 'react'
import { calculateTradeResult } from '../utils/math/index'

/**
 * Hook customizado para calcular métricas de trade com caching
 *
 * Utiliza useMemo para cachear o resultado dos cálculos,
 * evitando recomputação desnecessária quando o trade não muda.
 *
 * @param {Object} trade - Objeto do trade
 * @returns {Object} Métricas calculadas { pontos, bruto, liquido, isFechado, isProfit }
 *
 * @example
 * const metrics = useTradeMetrics(trade)
 * logger.debug(metrics.liquido) // Resultado líquido
 * logger.debug(metrics.isProfit) // true/false
 */
export function useTradeMetrics(trade) {
  return useMemo(() => {
    if (!trade) {
      return {
        pontos: 0,
        bruto: 0,
        liquido: 0,
        isFechado: false,
        isProfit: false
      }
    }

    const result = calculateTradeResult(trade)

    return {
      ...result,
      isProfit: result.liquido > 0
    }
  }, [trade])
}

/**
 * Hook para calcular múltiplas métricas de trades
 * Útil para listas de trades onde queremos apenas alguns campos
 *
 * @param {Array} trades - Array de trades
 * @returns {Map} Map de trade.id -> metrics
 *
 * @example
 * const metricsMap = useTradesMetrics(trades)
 * const tradeMetrics = metricsMap.get(trade.id)
 */
export function useTradesMetrics(trades) {
  return useMemo(() => {
    if (!trades || !Array.isArray(trades)) {
      return new Map()
    }

    const metricsMap = new Map()

    trades.forEach((trade) => {
      const result = calculateTradeResult(trade)
      metricsMap.set(trade.id, {
        ...result,
        isProfit: result.liquido > 0
      })
    })

    return metricsMap
  }, [trades])
}
