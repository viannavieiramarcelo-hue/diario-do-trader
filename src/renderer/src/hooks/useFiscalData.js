import { useState, useEffect } from 'react'
import { processFiscalHistory, calculateFiscalSummary } from '../utils/math/fiscal'

/**
 * Hook for processing fiscal data from trades
 * Follows the same pattern as useStatsData.js
 *
 * @param {Array} trades - Array of all trades
 * @param {Object} [yearFilter] - Optional year filter { year: number }
 * @returns {{
 *   fiscalHistory: Array,
 *   fiscalSummary: Object,
 *   isLoading: boolean
 * }}
 */
export function useFiscalData(trades = [], yearFilter = null) {
  const [fiscalHistory, setFiscalHistory] = useState([])
  const [fiscalSummary, setFiscalSummary] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setIsLoading(true)

    // Process all trades
    let history = processFiscalHistory(trades)

    // Apply year filter if provided
    if (yearFilter?.year) {
      history = history.filter((month) => month.year === yearFilter.year)
    }

    // Calculate summary
    const summary = calculateFiscalSummary(history)

    setFiscalHistory(history)
    setFiscalSummary(summary)
    setIsLoading(false)
  }, [trades, yearFilter?.year])

  return { fiscalHistory, fiscalSummary, isLoading }
}
