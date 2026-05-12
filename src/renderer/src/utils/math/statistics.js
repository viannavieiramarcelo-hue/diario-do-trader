/**
 * Basic statistics calculations for trades
 * Win rate, profit factor, max drawdown, risk/return ratio
 */

import { roundFloat, GAUGE_MAX_VALUE } from './core'
import { calculateTradeResult } from './tradeResult'

/**
 * Calcula a taxa de acerto (Win Rate) dos trades
 * @param {Array} trades - Lista de trades
 * @returns {{percentage: number, wins: number, losses: number, total: number}}
 */
export const calculateWinRate = (trades) => {
  const closedTrades = trades.filter((t) => {
    const result = calculateTradeResult(t)
    return result.isFechado
  })

  if (closedTrades.length === 0) {
    return { percentage: 0, wins: 0, losses: 0, total: 0, avgWin: 0, avgLoss: 0 }
  }

  let totalWin = 0
  let totalLoss = 0
  let wins = 0

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    if (result.liquido > 0) {
      wins++
      totalWin += result.liquido
    } else if (result.liquido < 0) {
      totalLoss += Math.abs(result.liquido)
    }
  })

  const losses = closedTrades.length - wins
  const percentage = roundFloat((wins / closedTrades.length) * 100, 1)
  const avgWin = wins > 0 ? roundFloat(totalWin / wins) : 0
  const avgLoss = losses > 0 ? roundFloat(totalLoss / losses) : 0

  return {
    percentage,
    wins,
    losses,
    total: closedTrades.length,
    avgWin,
    avgLoss
  }
}

/**
 * Calcula o Fator de Lucro (Profit Factor)
 * @param {Array} trades - Lista de trades
 * @returns {{value: number, classification: string, grossProfit: number, grossLoss: number}}
 */
export const calculateProfitFactor = (trades) => {
  const closedTrades = trades.filter((t) => {
    const result = calculateTradeResult(t)
    return result.isFechado
  })

  if (closedTrades.length === 0) {
    return { value: 0, classification: 'Sem Dados', grossProfit: 0, grossLoss: 0 }
  }

  let grossProfit = 0
  let grossLoss = 0

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    if (result.liquido > 0) {
      grossProfit += result.liquido
    } else if (result.liquido < 0) {
      grossLoss += Math.abs(result.liquido)
    }
  })

  if (grossLoss === 0) {
    return {
      value: grossProfit > 0 ? GAUGE_MAX_VALUE : 0,
      classification: grossProfit > 0 ? 'Perfeito' : 'Sem Dados',
      grossProfit: roundFloat(grossProfit),
      grossLoss: 0
    }
  }

  const value = roundFloat(grossProfit / grossLoss, 2)

  let classification = 'Ruim'
  if (value >= 2.5) classification = 'Excelente'
  else if (value >= 2.0) classification = 'Muito Bom'
  else if (value >= 1.5) classification = 'Bom'
  else if (value >= 1.0) classification = 'Neutro'

  return {
    value,
    classification,
    grossProfit: roundFloat(grossProfit),
    grossLoss: roundFloat(grossLoss)
  }
}

/**
 * Calcula o Máximo Drawdown (maior queda do pico ao fundo)
 * @param {Array} trades - Lista de trades
 * @returns {{percentage: number, value: number, peak: number}}
 */
export const calculateMaxDrawdown = (trades) => {
  const closedTrades = trades
    .filter((t) => {
      const result = calculateTradeResult(t)
      return result.isFechado
    })
    .sort((a, b) => {
      const dateStrA = (a.datetime_entrada || '').replace(' ', 'T')
      const dateStrB = (b.datetime_entrada || '').replace(' ', 'T')
      return new Date(dateStrA) - new Date(dateStrB)
    })

  if (closedTrades.length === 0) {
    return { percentage: 0, value: 0, peak: 0 }
  }

  let balance = 0
  let peak = 0
  let maxDrawdown = 0

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    balance += result.liquido

    if (balance > peak) {
      peak = balance
    }

    const drawdown = peak - balance
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown
    }
  })

  const percentage = peak > 0 ? roundFloat((maxDrawdown / peak) * 100, 1) : 0

  return {
    percentage,
    value: roundFloat(maxDrawdown),
    peak: roundFloat(peak)
  }
}

/**
 * Calcula o Risco/Retorno (Payoff Médio)
 * @param {Array} trades - Lista de trades
 * @returns {number}
 */
export const calculateRiskReturnRatio = (trades) => {
  const closedTrades = trades.filter((t) => {
    const result = calculateTradeResult(t)
    return result.isFechado
  })

  if (closedTrades.length === 0) return 0

  const wins = []
  const losses = []

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    if (result.liquido > 0) {
      wins.push(result.liquido)
    } else if (result.liquido < 0) {
      losses.push(Math.abs(result.liquido))
    }
  })

  if (wins.length === 0 || losses.length === 0) return 0

  const avgWin = wins.reduce((sum, val) => sum + val, 0) / wins.length
  const avgLoss = losses.reduce((sum, val) => sum + val, 0) / losses.length

  return roundFloat(avgWin / avgLoss, 1)
}

/**
 * Calcula todas as estatísticas básicas de uma vez
 * @param {Array} trades - Lista de trades
 * @returns {Object} Objeto com todas as estatísticas
 */
export const calculateAllStats = (trades) => {
  return {
    winRate: calculateWinRate(trades),
    profitFactor: calculateProfitFactor(trades),
    maxDrawdown: calculateMaxDrawdown(trades),
    riskReturnRatio: calculateRiskReturnRatio(trades)
  }
}
