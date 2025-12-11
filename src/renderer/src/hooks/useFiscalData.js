import { useState, useEffect, useMemo } from 'react'
import { processFiscalHistory, calculateFiscalSummary } from '../utils/math/fiscal'

/**
 * Hook for processing fiscal data from trades
 * Follows the same pattern as useStatsData.js
 *
 * @param {Array} trades - Array of all trades
 * @param {number} [year] - Optional year filter (just the year number)
 * @returns {{
 *   fiscalHistory: Array,
 *   fiscalSummary: Object,
 *   isLoading: boolean
 * }}
 */
export function useFiscalData(trades = [], year = null) {
  const [fiscalHistory, setFiscalHistory] = useState([])
  const [fiscalSummary, setFiscalSummary] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Memoize the year to prevent object recreation on each render
  const stableYear = useMemo(() => year, [year])

  useEffect(() => {
    setIsLoading(true)

    // Process all trades
    let history = processFiscalHistory(trades)

    // Apply year filter if provided
    if (stableYear) {
      history = history.filter((month) => month.year === stableYear)
    }

    // Calculate summary
    const summary = calculateFiscalSummary(history)

    setFiscalHistory(history)
    setFiscalSummary(summary)
    setIsLoading(false)
  }, [trades, stableYear])

  return { fiscalHistory, fiscalSummary, isLoading }
}
