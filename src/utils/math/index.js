/**
 * Math utilities - Central re-export
 *
 * This module re-exports all math utilities from the modular structure.
 * Import from this file to get all utilities in one place.
 *
 * Example:
 *   import { calculateWinRate, formatCurrency } from '../utils/math'
 */

// Core utilities
export { toSafeNumber, roundFloat, formatCurrency, GAUGE_MAX_VALUE, MAX_SAMPLE_SIZE } from './core'

// Trade result calculations
export {
  calculateTradeResult,
  calculateRiskValue,
  calculateRMultiple,
  calculateEfficiencyIndex,
  calculateFinancialExcursions,
  sumRiskBrlForDay
} from './tradeResult'

// Basic statistics
export {
  calculateWinRate,
  calculateProfitFactor,
  calculateMaxDrawdown,
  calculateRiskReturnRatio,
  calculateAllStats
} from './statistics'

// Equity curves
export { calculateEquityCurve, calculateEquityCurveInR } from './equity'

// Streak analysis
export { calculateExpectedStreak, calculateStreaks, calculateCalmarRatio } from './streaks'

// Advanced metrics
export {
  calculateRiskIntegrity,
  calculateBreakevenR,
  calculateStatsBySetup,
  calculateReflectionIndex,
  calculateExpectancyInR,
  calculateSQN,
  calculateRiskOfRuin,
  calculateDirectionalStats,
  calculateAverageEfficiency,
  calculatePlanAdherence,
  calculateAllStatsExtended,
  calculateStatsByField,
  calculateStatsByHour,
  calculateStatsByDayOfWeek,
  calculateStatsByDayHour,
  calculateAverageExcursions,
  calculateSharpeLikeR
} from './advanced'

// Insights (Performance)
export {
  buildBehavioralInsights,
  buildTimingInsights,
  BEHAVIORAL_INSIGHTS_DISPLAY_LIMIT,
  TIMING_INSIGHTS_DISPLAY_LIMIT
} from './insights'

// Next Actions (Performance — P2.1)
export { buildNextActions } from './nextActions'

// Fiscal calculations (DARF, taxes)
export {
  // Day Trade
  isDayTrade,
  groupTradesByMonth,
  calculateMonthlyResult,
  calculateDarfForMonth,
  calculateLastBusinessDay,
  calculateDarfDueDate,
  calculateDarfDueDateWithHolidays,
  processFiscalHistory,
  calculateFiscalSummary,
  // Swing Trade
  isSwingTrade,
  groupTradesByMonthAndType,
  calculateSwingMonthlyResult,
  calculateSwingDarfForMonth,
  processConsolidatedFiscalHistory,
  calculateConsolidatedSummary,
  // Constants
  DAY_TRADE_TAX_RATE,
  SWING_TRADE_TAX_RATE,
  SWING_TRADE_EXEMPTION_LIMIT
} from './fiscal'
