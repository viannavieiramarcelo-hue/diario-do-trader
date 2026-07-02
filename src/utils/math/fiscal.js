/**
 * Fiscal calculation utilities for Brazilian tax (DARF) on trading
 *
 * Day Trade rules:
 * - 20% tax on net profit
 * - 1% IRRF withheld at source
 * - Losses compensate only future months (same nature)
 * - DARF due: last business day of following month
 *
 * @module utils/math/fiscal
 */

import { calculateTradeResult } from './tradeResult'
import { roundFloat } from './core'
import { getLastBusinessDayOfMonth, getCachedHolidays } from '../holidays'

// ============================================================================
// CONSTANTS
// ============================================================================

/** Day Trade tax rate (20%) */
export const DAY_TRADE_TAX_RATE = 0.2

/** Swing Trade tax rate (15%) - for future use */
export const SWING_TRADE_TAX_RATE = 0.15

/** Swing Trade monthly exemption limit (R$ 20,000) - for future use */
export const SWING_TRADE_EXEMPTION_LIMIT = 20000

/** Day Trade IRRF rate (1%) withheld at source on net result */
export const DAY_TRADE_IRRF_RATE = 0.01

// ============================================================================
// IRRF INFERENCE
// ============================================================================

/**
 * Infere o IRRF de Day Trade conforme regra da Receita:
 *   IRRF = 1% × max(0, resultado_bruto - custo_operacional)
 *
 * - Não há IRRF em prejuízo.
 * - O custo operacional **entra na base de cálculo** (o IRRF incide sobre o
 *   resultado líquido fiscal, não sobre o bruto).
 * - Use esta função tanto na importação (custo geralmente 0) quanto no
 *   formulário de edição (após o trader preencher o custo manualmente).
 *
 * @param {number} brutoFinanceiro - Resultado bruto em R$ (pontos × tick × qtd, com sinal)
 * @param {number} [custoOperacional=0] - Corretagem + emolumentos em R$
 * @returns {number} IRRF estimado em R$ (>=0, com 2 casas decimais)
 */
export function calculateDayTradeIrrf(brutoFinanceiro, custoOperacional = 0) {
  const bruto = parseFloat(brutoFinanceiro) || 0
  const custo = parseFloat(custoOperacional) || 0
  const liquidoFiscal = bruto - custo
  if (liquidoFiscal <= 0) return 0
  return roundFloat(liquidoFiscal * DAY_TRADE_IRRF_RATE, 2)
}

// ============================================================================
// TRADE CLASSIFICATION
// ============================================================================

/**
 * Checks if a trade is a Day Trade (same day entry and exit)
 * @param {Object} trade - Trade object with datetime_entrada and datetime_saida
 * @returns {boolean} True if it's a Day Trade
 */
export function isDayTrade(trade) {
  if (!trade.datetime_entrada || !trade.datetime_saida) return false
  const entrada = new Date(trade.datetime_entrada.replace(' ', 'T'))
  const saida = new Date(trade.datetime_saida.replace(' ', 'T'))
  return entrada.toDateString() === saida.toDateString()
}

// ============================================================================
// MONTHLY GROUPING
// ============================================================================

/**
 * Groups trades by month using datetime_entrada
 * @param {Array} trades - List of all trades
 * @param {boolean} [dayTradeOnly=true] - Filter only Day Trades
 * @returns {Map<string, Array>} Map with key "YYYY-MM" and array of trades
 */
export function groupTradesByMonth(trades, dayTradeOnly = true) {
  const grouped = new Map()

  // Filter closed trades
  const closedTrades = trades.filter((trade) => {
    const result = calculateTradeResult(trade)
    if (!result.isFechado) return false
    if (dayTradeOnly && !isDayTrade(trade)) return false
    return true
  })

  // Group by month
  closedTrades.forEach((trade) => {
    const dateStr = (trade.datetime_entrada || '').replace(' ', 'T')
    if (!dateStr) return

    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return

    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const monthKey = `${year}-${month}`

    if (!grouped.has(monthKey)) {
      grouped.set(monthKey, [])
    }
    grouped.get(monthKey).push(trade)
  })

  // Sort keys chronologically
  return new Map([...grouped.entries()].sort())
}

// ============================================================================
// MONTHLY RESULT CALCULATION
// ============================================================================

/**
 * Calculates monthly net result and IRRF withheld for fiscal purposes.
 * Uses `liquidoFiscal` (without IRRF deduction) to avoid double-counting.
 *
 * @param {Array} trades - Trades for a single month
 * @returns {{ lucroLiquido: number, irrfRetido: number, tradesCount: number }}
 */
export function calculateMonthlyResult(trades) {
  let lucroLiquido = 0
  let irrfRetido = 0

  trades.forEach((trade) => {
    const result = calculateTradeResult(trade)
    if (result.isFechado) {
      // Usa liquidoFiscal (sem IRRF) para base de cálculo DARF
      // IRRF será deduzido do imposto devido, não da base tributável
      lucroLiquido += result.liquidoFiscal
      irrfRetido += parseFloat(trade.irrf_descontado) || 0
    }
  })

  return {
    lucroLiquido: roundFloat(lucroLiquido),
    irrfRetido: roundFloat(irrfRetido),
    tradesCount: trades.length
  }
}

// ============================================================================
// DARF CALCULATION
// ============================================================================

/**
 * Calculates DARF for a month with loss compensation
 * @param {number} lucroLiquido - Net result for the month
 * @param {number} irrfRetido - IRRF already withheld at source
 * @param {number} prejuizoAnterior - Accumulated loss from previous months
 * @param {number} [taxRate=0.20] - Tax rate (0.20 for Day Trade)
 * @returns {{
 *   baseTributavel: number,
 *   impostoDevido: number,
 *   darfAPagar: number,
 *   prejuizoUtilizado: number,
 *   prejuizoRestante: number
 * }}
 */
export function calculateDarfForMonth(
  lucroLiquido,
  irrfRetido,
  prejuizoAnterior,
  taxRate = DAY_TRADE_TAX_RATE
) {
  // If no profit, accumulate loss
  if (lucroLiquido <= 0) {
    return {
      baseTributavel: 0,
      impostoDevido: 0,
      darfAPagar: 0,
      prejuizoUtilizado: 0,
      prejuizoRestante: roundFloat(Math.abs(lucroLiquido) + prejuizoAnterior)
    }
  }

  // Calculate loss compensation
  const prejuizoUtilizado = Math.min(prejuizoAnterior, lucroLiquido)
  const baseTributavel = roundFloat(lucroLiquido - prejuizoUtilizado)

  // Calculate tax
  const impostoDevido = roundFloat(baseTributavel * taxRate)

  // Subtract IRRF already withheld
  const darfAPagar = roundFloat(Math.max(0, impostoDevido - irrfRetido))

  // Remaining accumulated loss
  const prejuizoRestante = roundFloat(prejuizoAnterior - prejuizoUtilizado)

  return {
    baseTributavel,
    impostoDevido,
    darfAPagar,
    prejuizoUtilizado,
    prejuizoRestante
  }
}

// ============================================================================
// DUE DATE CALCULATION
// ============================================================================

/**
 * Calculates the last business day of a month (weekends only, no holidays)
 * @deprecated Use calculateDarfDueDateWithHolidays for accurate calculation
 * @param {number} year - Year
 * @param {number} month - Month (1-12)
 * @returns {Date} Last business day of the month
 */
export function calculateLastBusinessDay(year, month) {
  // Get last day of month
  const lastDay = new Date(year, month, 0) // month is 1-indexed, so month gives last day

  // Move back if weekend
  while (lastDay.getDay() === 0 || lastDay.getDay() === 6) {
    lastDay.setDate(lastDay.getDate() - 1)
  }

  return lastDay
}

/**
 * Calculates DARF due date (last business day of following month)
 * @deprecated Use calculateDarfDueDateWithHolidays for accurate calculation
 * @param {number} year - Trade year
 * @param {number} month - Trade month (1-12)
 * @returns {Date} DARF due date
 */
export function calculateDarfDueDate(year, month) {
  // Following month
  let dueYear = year
  let dueMonth = month + 1

  if (dueMonth > 12) {
    dueMonth = 1
    dueYear++
  }

  return calculateLastBusinessDay(dueYear, dueMonth)
}

/**
 * Calculates DARF due date considering national holidays
 * @param {number} year - Trade year
 * @param {number} month - Trade month (1-12)
 * @returns {Date} DARF due date (last business day of following month)
 */
export function calculateDarfDueDateWithHolidays(year, month) {
  // Following month
  let dueYear = year
  let dueMonth = month + 1

  if (dueMonth > 12) {
    dueMonth = 1
    dueYear++
  }

  // Get holidays for the due year
  const holidays = getCachedHolidays(dueYear)

  return getLastBusinessDayOfMonth(dueYear, dueMonth, holidays)
}

// ============================================================================
// FISCAL HISTORY PROCESSING
// ============================================================================

/**
 * Processes all trades and returns complete fiscal history
 * @param {Array} trades - All trades from the system
 * @returns {Array<{
 *   year: number,
 *   month: number,
 *   monthKey: string,
 *   lucroLiquido: number,
 *   irrfRetido: number,
 *   prejuizoAnterior: number,
 *   baseTributavel: number,
 *   impostoDevido: number,
 *   darfAPagar: number,
 *   prejuizoAcumulado: number,
 *   vencimentoDarf: Date,
 *   tradesCount: number
 * }>}
 */
export function processFiscalHistory(trades) {
  const grouped = groupTradesByMonth(trades, true) // Day Trade only
  let prejuizoAcumulado = 0
  const result = []

  grouped.forEach((monthTrades, monthKey) => {
    const [yearStr, monthStr] = monthKey.split('-')
    const year = parseInt(yearStr, 10)
    const month = parseInt(monthStr, 10)

    // Calculate monthly result
    const { lucroLiquido, irrfRetido, tradesCount } = calculateMonthlyResult(monthTrades)

    // Calculate DARF with loss compensation
    const darf = calculateDarfForMonth(lucroLiquido, irrfRetido, prejuizoAcumulado)

    // Calculate due date (now with holidays)
    const vencimentoDarf = calculateDarfDueDateWithHolidays(year, month)

    // Build result object
    result.push({
      year,
      month,
      monthKey,
      lucroLiquido,
      irrfRetido,
      prejuizoAnterior: prejuizoAcumulado,
      baseTributavel: darf.baseTributavel,
      impostoDevido: darf.impostoDevido,
      darfAPagar: darf.darfAPagar,
      prejuizoAcumulado: darf.prejuizoRestante,
      vencimentoDarf,
      tradesCount
    })

    // Update accumulated loss for next month
    prejuizoAcumulado = darf.prejuizoRestante
  })

  return result
}

// ============================================================================
// SUMMARY CALCULATIONS
// ============================================================================

/**
 * Calculates fiscal summary for a given period
 * @param {Array} fiscalHistory - Result from processFiscalHistory
 * @returns {{
 *   totalLucro: number,
 *   totalPrejuizo: number,
 *   totalImpostoDevido: number,
 *   totalDarfAPagar: number,
 *   prejuizoAcumuladoAtual: number,
 *   mesesComDarf: number
 * }}
 */
export function calculateFiscalSummary(fiscalHistory) {
  let totalLucro = 0
  let totalPrejuizo = 0
  let totalImpostoDevido = 0
  let totalDarfAPagar = 0
  let mesesComDarf = 0

  fiscalHistory.forEach((month) => {
    if (month.lucroLiquido > 0) {
      totalLucro += month.lucroLiquido
    } else {
      totalPrejuizo += Math.abs(month.lucroLiquido)
    }
    totalImpostoDevido += month.impostoDevido
    totalDarfAPagar += month.darfAPagar

    if (month.darfAPagar > 0) {
      mesesComDarf++
    }
  })

  // Get current accumulated loss (from last month)
  const prejuizoAcumuladoAtual =
    fiscalHistory.length > 0 ? fiscalHistory[fiscalHistory.length - 1].prejuizoAcumulado : 0

  return {
    totalLucro: roundFloat(totalLucro),
    totalPrejuizo: roundFloat(totalPrejuizo),
    totalImpostoDevido: roundFloat(totalImpostoDevido),
    totalDarfAPagar: roundFloat(totalDarfAPagar),
    prejuizoAcumuladoAtual: roundFloat(prejuizoAcumuladoAtual),
    mesesComDarf
  }
}

// ============================================================================
// SWING TRADE SUPPORT
// ============================================================================

/**
 * Checks if a trade is a Swing Trade (different day entry and exit)
 * @param {Object} trade - Trade object
 * @returns {boolean} True if it's a Swing Trade
 */
export function isSwingTrade(trade) {
  if (!trade.datetime_entrada || !trade.datetime_saida) return false
  return !isDayTrade(trade)
}

/**
 * Groups trades by month and type (Day Trade vs Swing Trade)
 * @param {Array} trades - List of all trades
 * @returns {Map<string, { dayTrades: Array, swingTrades: Array }>}
 */
export function groupTradesByMonthAndType(trades) {
  const grouped = new Map()

  // Filter closed trades
  const closedTrades = trades.filter((trade) => {
    const result = calculateTradeResult(trade)
    return result.isFechado
  })

  // Group by month and type
  closedTrades.forEach((trade) => {
    const dateStr = (trade.datetime_entrada || '').replace(' ', 'T')
    if (!dateStr) return

    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return

    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const monthKey = `${year}-${month}`

    if (!grouped.has(monthKey)) {
      grouped.set(monthKey, { dayTrades: [], swingTrades: [] })
    }

    const monthData = grouped.get(monthKey)
    if (isDayTrade(trade)) {
      monthData.dayTrades.push(trade)
    } else {
      monthData.swingTrades.push(trade)
    }
  })

  // Sort keys chronologically
  return new Map([...grouped.entries()].sort())
}

/**
 * Calculates Swing Trade monthly result including sales volume for exemption check.
 * Uses `liquidoFiscal` (without IRRF deduction) to avoid double-counting.
 *
 * @param {Array} trades - Swing Trades for a single month
 * @returns {{
 *   lucroLiquido: number,
 *   irrfRetido: number,
 *   vendasTotal: number,
 *   tradesCount: number
 * }}
 */
export function calculateSwingMonthlyResult(trades) {
  let lucroLiquido = 0
  let irrfRetido = 0
  let vendasTotal = 0

  trades.forEach((trade) => {
    const result = calculateTradeResult(trade)
    if (result.isFechado) {
      // Usa liquidoFiscal (sem IRRF) para base de cálculo DARF
      lucroLiquido += result.liquidoFiscal
      irrfRetido += parseFloat(trade.irrf_descontado) || 0

      // Calculate sales volume for exemption
      // For sell operations, use entry price * qty * tick
      // For buy operations, use exit price * qty * tick (closing the position)
      const pSaida = parseFloat(trade.preco_saida) || 0
      const qtd = parseFloat(trade.qtd_contratos) || 0
      const tick = parseFloat(trade.valor_tick) || 1

      vendasTotal += pSaida * qtd * tick
    }
  })

  return {
    lucroLiquido: roundFloat(lucroLiquido),
    irrfRetido: roundFloat(irrfRetido),
    vendasTotal: roundFloat(vendasTotal),
    tradesCount: trades.length
  }
}

/**
 * Calculates Swing Trade DARF with exemption check
 * Swing Trade is exempt when monthly sales <= R$ 20,000
 *
 * @param {number} lucroLiquido - Net result for the month
 * @param {number} irrfRetido - IRRF already withheld at source
 * @param {number} prejuizoAnterior - Accumulated loss from previous months
 * @param {number} vendasTotal - Total sales volume for exemption check
 * @returns {{
 *   isento: boolean,
 *   baseTributavel: number,
 *   impostoDevido: number,
 *   darfAPagar: number,
 *   prejuizoUtilizado: number,
 *   prejuizoRestante: number
 * }}
 */
export function calculateSwingDarfForMonth(
  lucroLiquido,
  irrfRetido,
  prejuizoAnterior,
  vendasTotal
) {
  // Check exemption: sales <= R$ 20,000 AND profit > 0
  const isento = vendasTotal <= SWING_TRADE_EXEMPTION_LIMIT && lucroLiquido > 0

  // If exempt with profit, no tax but no loss accumulation either
  if (isento) {
    return {
      isento: true,
      baseTributavel: 0,
      impostoDevido: 0,
      darfAPagar: 0,
      prejuizoUtilizado: 0,
      prejuizoRestante: prejuizoAnterior // Keep previous loss
    }
  }

  // If no profit, accumulate loss
  if (lucroLiquido <= 0) {
    return {
      isento: false,
      baseTributavel: 0,
      impostoDevido: 0,
      darfAPagar: 0,
      prejuizoUtilizado: 0,
      prejuizoRestante: roundFloat(Math.abs(lucroLiquido) + prejuizoAnterior)
    }
  }

  // Calculate loss compensation
  const prejuizoUtilizado = Math.min(prejuizoAnterior, lucroLiquido)
  const baseTributavel = roundFloat(lucroLiquido - prejuizoUtilizado)

  // Calculate tax at 15%
  const impostoDevido = roundFloat(baseTributavel * SWING_TRADE_TAX_RATE)

  // Subtract IRRF already withheld
  const darfAPagar = roundFloat(Math.max(0, impostoDevido - irrfRetido))

  // Remaining accumulated loss
  const prejuizoRestante = roundFloat(prejuizoAnterior - prejuizoUtilizado)

  return {
    isento: false,
    baseTributavel,
    impostoDevido,
    darfAPagar,
    prejuizoUtilizado,
    prejuizoRestante
  }
}

/**
 * Processes complete fiscal history for both Day Trade and Swing Trade
 * @param {Array} trades - All trades from the system
 * @returns {Array<{
 *   year: number,
 *   month: number,
 *   monthKey: string,
 *   dayTrade: { lucroLiquido, irrfRetido, baseTributavel, impostoDevido, darfAPagar, prejuizoAcumulado, tradesCount },
 *   swingTrade: { lucroLiquido, irrfRetido, vendasTotal, isento, baseTributavel, impostoDevido, darfAPagar, prejuizoAcumulado, tradesCount },
 *   totalDarfAPagar: number,
 *   vencimentoDarf: Date
 * }>}
 */
export function processConsolidatedFiscalHistory(trades, options = {}) {
  const {
    openingLossDayTrade = 0,
    openingLossSwingTrade = 0
  } = options

  const grouped = groupTradesByMonthAndType(trades)
  let dayTradePrejuizo = Math.max(0, openingLossDayTrade)
  let swingTradePrejuizo = Math.max(0, openingLossSwingTrade)
  const result = []

  grouped.forEach((monthTrades, monthKey) => {
    const [yearStr, monthStr] = monthKey.split('-')
    const year = parseInt(yearStr, 10)
    const month = parseInt(monthStr, 10)

    // Process Day Trades
    const dayTradeResult = calculateMonthlyResult(monthTrades.dayTrades)
    const dayTradeDarf = calculateDarfForMonth(
      dayTradeResult.lucroLiquido,
      dayTradeResult.irrfRetido,
      dayTradePrejuizo
    )

    // Process Swing Trades
    const swingTradeResult = calculateSwingMonthlyResult(monthTrades.swingTrades)
    const swingTradeDarf = calculateSwingDarfForMonth(
      swingTradeResult.lucroLiquido,
      swingTradeResult.irrfRetido,
      swingTradePrejuizo,
      swingTradeResult.vendasTotal
    )

    // Calculate due date
    const vencimentoDarf = calculateDarfDueDateWithHolidays(year, month)

    // Build result object
    result.push({
      year,
      month,
      monthKey,
      dayTrade: {
        lucroLiquido: dayTradeResult.lucroLiquido,
        irrfRetido: dayTradeResult.irrfRetido,
        baseTributavel: dayTradeDarf.baseTributavel,
        impostoDevido: dayTradeDarf.impostoDevido,
        darfAPagar: dayTradeDarf.darfAPagar,
        prejuizoAnterior: dayTradePrejuizo,
        prejuizoAcumulado: dayTradeDarf.prejuizoRestante,
        tradesCount: dayTradeResult.tradesCount
      },
      swingTrade: {
        lucroLiquido: swingTradeResult.lucroLiquido,
        irrfRetido: swingTradeResult.irrfRetido,
        vendasTotal: swingTradeResult.vendasTotal,
        isento: swingTradeDarf.isento,
        baseTributavel: swingTradeDarf.baseTributavel,
        impostoDevido: swingTradeDarf.impostoDevido,
        darfAPagar: swingTradeDarf.darfAPagar,
        prejuizoAnterior: swingTradePrejuizo,
        prejuizoAcumulado: swingTradeDarf.prejuizoRestante,
        tradesCount: swingTradeResult.tradesCount
      },
      totalDarfAPagar: roundFloat(dayTradeDarf.darfAPagar + swingTradeDarf.darfAPagar),
      vencimentoDarf
    })

    // Update accumulated losses for next month
    dayTradePrejuizo = dayTradeDarf.prejuizoRestante
    swingTradePrejuizo = swingTradeDarf.prejuizoRestante
  })

  return result
}

/**
 * Calculates consolidated fiscal summary for both trade types
 * @param {Array} consolidatedHistory - Result from processConsolidatedFiscalHistory
 * @returns {{
 *   dayTrade: { totalLucro, totalPrejuizo, totalDarf, prejuizoAtual },
 *   swingTrade: { totalLucro, totalPrejuizo, totalDarf, prejuizoAtual, mesesIsentos },
 *   totalDarfAPagar: number
 * }}
 */
export function calculateConsolidatedSummary(consolidatedHistory, options = {}) {
  const summary = {
    dayTrade: { totalLucro: 0, totalPrejuizo: 0, totalDarf: 0, prejuizoAtual: 0 },
    swingTrade: {
      totalLucro: 0,
      totalPrejuizo: 0,
      totalDarf: 0,
      prejuizoAtual: 0,
      mesesIsentos: 0
    },
    totalDarfAPagar: 0
  }

  consolidatedHistory.forEach((month) => {
    // Day Trade
    if (month.dayTrade.lucroLiquido > 0) {
      summary.dayTrade.totalLucro += month.dayTrade.lucroLiquido
    } else {
      summary.dayTrade.totalPrejuizo += Math.abs(month.dayTrade.lucroLiquido)
    }
    summary.dayTrade.totalDarf += month.dayTrade.darfAPagar

    // Swing Trade
    if (month.swingTrade.lucroLiquido > 0) {
      summary.swingTrade.totalLucro += month.swingTrade.lucroLiquido
    } else {
      summary.swingTrade.totalPrejuizo += Math.abs(month.swingTrade.lucroLiquido)
    }
    summary.swingTrade.totalDarf += month.swingTrade.darfAPagar

    if (month.swingTrade.isento) {
      summary.swingTrade.mesesIsentos++
    }

    summary.totalDarfAPagar += month.totalDarfAPagar
  })

  // Get current accumulated losses (or opening balance when there are no months yet)
  if (consolidatedHistory.length > 0) {
    const lastMonth = consolidatedHistory[consolidatedHistory.length - 1]
    summary.dayTrade.prejuizoAtual = lastMonth.dayTrade.prejuizoAcumulado
    summary.swingTrade.prejuizoAtual = lastMonth.swingTrade.prejuizoAcumulado
  } else if (options?.openingLossDayTrade || options?.openingLossSwingTrade) {
    summary.dayTrade.prejuizoAtual = Math.max(0, options.openingLossDayTrade ?? 0)
    summary.swingTrade.prejuizoAtual = Math.max(0, options.openingLossSwingTrade ?? 0)
  }

  // Round all values
  summary.dayTrade.totalLucro = roundFloat(summary.dayTrade.totalLucro)
  summary.dayTrade.totalPrejuizo = roundFloat(summary.dayTrade.totalPrejuizo)
  summary.dayTrade.totalDarf = roundFloat(summary.dayTrade.totalDarf)
  summary.swingTrade.totalLucro = roundFloat(summary.swingTrade.totalLucro)
  summary.swingTrade.totalPrejuizo = roundFloat(summary.swingTrade.totalPrejuizo)
  summary.swingTrade.totalDarf = roundFloat(summary.swingTrade.totalDarf)
  summary.totalDarfAPagar = roundFloat(summary.totalDarfAPagar)

  return summary
}
