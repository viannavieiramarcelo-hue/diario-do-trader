import { useState, useEffect, useMemo } from 'react'
import {
  processConsolidatedFiscalHistory,
  calculateConsolidatedSummary
} from '../utils/math/fiscal'

/**
 * Hook for processing fiscal data from trades
 * Processes both Day Trade and Swing Trade, returning a unified structure
 * that's backward compatible with the old Day Trade-only format.
 *
 * @param {Array} trades - Array of all trades
 * @param {Object} [options] - Options object
 * @param {number} [options.year] - Optional year filter
 * @returns {{
 *   fiscalHistory: Array,
 *   fiscalSummary: Object,
 *   isLoading: boolean,
 * }}
 */
export function useFiscalData(trades = [], options = {}) {
  const { year = null } = options

  const [fiscalHistory, setFiscalHistory] = useState([])
  const [fiscalSummary, setFiscalSummary] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Memoize year to prevent recreation on each render
  const stableYear = useMemo(() => year, [year])

  useEffect(() => {
    setIsLoading(true)

    // Process consolidated history (Day Trade + Swing Trade)
    let history = processConsolidatedFiscalHistory(trades)

    // Apply year filter if provided
    if (stableYear) {
      history = history.filter((month) => month.year === stableYear)
    }

    // Transform to backward-compatible format while adding consolidated data
    // This allows existing TaxesPage UI to work with minimal changes
    const compatibleHistory = history.map((month) => ({
      // Core identifiers
      year: month.year,
      month: month.month,
      monthKey: month.monthKey,
      vencimentoDarf: month.vencimentoDarf,

      // Backward-compat: Primary values (sum of DT + ST)
      lucroLiquido: month.dayTrade.lucroLiquido + month.swingTrade.lucroLiquido,
      irrfRetido: month.dayTrade.irrfRetido + month.swingTrade.irrfRetido,
      baseTributavel: month.dayTrade.baseTributavel + month.swingTrade.baseTributavel,
      impostoDevido: month.dayTrade.impostoDevido + month.swingTrade.impostoDevido,
      darfAPagar: month.totalDarfAPagar,
      prejuizoAnterior: month.dayTrade.prejuizoAnterior + month.swingTrade.prejuizoAnterior,
      prejuizoAcumulado: month.dayTrade.prejuizoAcumulado + month.swingTrade.prejuizoAcumulado,
      tradesCount: month.dayTrade.tradesCount + month.swingTrade.tradesCount,

      // NEW: Detailed breakdown by type
      dayTrade: month.dayTrade,
      swingTrade: month.swingTrade,

      // NEW: Convenience flags
      hasSwingTrade: month.swingTrade.tradesCount > 0,
      swingTradeIsento: month.swingTrade.isento,
      totalDarfAPagar: month.totalDarfAPagar
    }))

    // Calculate summary
    const rawSummary = calculateConsolidatedSummary(history)

    // Transform summary to backward-compatible format
    const compatibleSummary = {
      // Backward-compat: Totals (DT + ST combined)
      totalLucro: rawSummary.dayTrade.totalLucro + rawSummary.swingTrade.totalLucro,
      totalPrejuizo: rawSummary.dayTrade.totalPrejuizo + rawSummary.swingTrade.totalPrejuizo,
      totalImpostoDevido: rawSummary.dayTrade.totalDarf + rawSummary.swingTrade.totalDarf,
      totalDarfAPagar: rawSummary.totalDarfAPagar,
      prejuizoAcumuladoAtual:
        rawSummary.dayTrade.prejuizoAtual + rawSummary.swingTrade.prejuizoAtual,
      mesesComDarf: compatibleHistory.filter((m) => m.darfAPagar > 0).length,

      // NEW: Detailed breakdown by type
      dayTrade: rawSummary.dayTrade,
      swingTrade: rawSummary.swingTrade
    }

    setFiscalHistory(compatibleHistory)
    setFiscalSummary(compatibleSummary)
    setIsLoading(false)
  }, [trades, stableYear])

  return {
    fiscalHistory,
    fiscalSummary,
    isLoading
  }
}
