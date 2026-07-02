import { useState, useEffect, useMemo } from 'react'
import {
  processConsolidatedFiscalHistory,
  calculateConsolidatedSummary
} from '../utils/math/fiscal'

function toCompatibleHistory(history) {
  return history.map((month) => ({
    year: month.year,
    month: month.month,
    monthKey: month.monthKey,
    vencimentoDarf: month.vencimentoDarf,

    lucroLiquido: month.dayTrade.lucroLiquido + month.swingTrade.lucroLiquido,
    irrfRetido: month.dayTrade.irrfRetido + month.swingTrade.irrfRetido,
    baseTributavel: month.dayTrade.baseTributavel + month.swingTrade.baseTributavel,
    impostoDevido: month.dayTrade.impostoDevido + month.swingTrade.impostoDevido,
    darfAPagar: month.totalDarfAPagar,
    prejuizoAnterior: month.dayTrade.prejuizoAnterior + month.swingTrade.prejuizoAnterior,
    prejuizoAcumulado: month.dayTrade.prejuizoAcumulado + month.swingTrade.prejuizoAcumulado,
    tradesCount: month.dayTrade.tradesCount + month.swingTrade.tradesCount,

    dayTrade: month.dayTrade,
    swingTrade: month.swingTrade,

    hasSwingTrade: month.swingTrade.tradesCount > 0,
    swingTradeIsento: month.swingTrade.isento,
    totalDarfAPagar: month.totalDarfAPagar
  }))
}

function toCompatibleSummary(rawSummary, compatibleHistory) {
  return {
    totalLucro: rawSummary.dayTrade.totalLucro + rawSummary.swingTrade.totalLucro,
    totalPrejuizo: rawSummary.dayTrade.totalPrejuizo + rawSummary.swingTrade.totalPrejuizo,
    totalImpostoDevido: rawSummary.dayTrade.totalDarf + rawSummary.swingTrade.totalDarf,
    totalDarfAPagar: rawSummary.totalDarfAPagar,
    prejuizoAcumuladoAtual:
      rawSummary.dayTrade.prejuizoAtual + rawSummary.swingTrade.prejuizoAtual,
    mesesComDarf: compatibleHistory.filter((m) => m.darfAPagar > 0).length,
    dayTrade: rawSummary.dayTrade,
    swingTrade: rawSummary.swingTrade
  }
}

/**
 * Hook for processing fiscal data from trades
 * Processes both Day Trade and Swing Trade, returning a unified structure
 * that's backward compatible with the old Day Trade-only format.
 *
 * @param {Array} trades - Array of all trades
 * @param {Object} [options] - Options object
 * @param {number} [options.year] - Optional year filter (display only)
 * @param {number} [options.openingLossDayTrade] - Prejuízo acumulado DT antes da plataforma
 * @param {number} [options.openingLossSwingTrade] - Prejuízo acumulado ST antes da plataforma
 * @returns {{
 *   fiscalHistory: Array,
 *   fiscalSummary: Object,
 *   globalFiscalSummary: Object,
 *   isLoading: boolean,
 * }}
 */
export function useFiscalData(trades = [], options = {}) {
  const {
    year = null,
    openingLossDayTrade = 0,
    openingLossSwingTrade = 0
  } = options

  const [fiscalHistory, setFiscalHistory] = useState([])
  const [fiscalSummary, setFiscalSummary] = useState(null)
  const [globalFiscalSummary, setGlobalFiscalSummary] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const stableYear = useMemo(() => year, [year])
  const fiscalOptions = useMemo(
    () => ({ openingLossDayTrade, openingLossSwingTrade }),
    [openingLossDayTrade, openingLossSwingTrade]
  )

  useEffect(() => {
    setIsLoading(true)

    const fullHistory = processConsolidatedFiscalHistory(trades, fiscalOptions)
    const filteredHistory = stableYear
      ? fullHistory.filter((month) => month.year === stableYear)
      : fullHistory

    const compatibleHistory = toCompatibleHistory(filteredHistory)
    const rawYearSummary = calculateConsolidatedSummary(filteredHistory, fiscalOptions)
    const rawGlobalSummary = calculateConsolidatedSummary(fullHistory, fiscalOptions)

    setFiscalHistory(compatibleHistory)
    setFiscalSummary(toCompatibleSummary(rawYearSummary, compatibleHistory))
    setGlobalFiscalSummary(toCompatibleSummary(rawGlobalSummary, toCompatibleHistory(fullHistory)))
    setIsLoading(false)
  }, [trades, stableYear, fiscalOptions])

  return {
    fiscalHistory,
    fiscalSummary,
    globalFiscalSummary,
    isLoading
  }
}
