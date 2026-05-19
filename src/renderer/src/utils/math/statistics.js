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
    return { percentage: 0, wins: 0, losses: 0, breakeven: 0, total: 0, avgWin: 0, avgLoss: 0 }
  }

  let totalWin = 0
  let totalLoss = 0
  let wins = 0
  let breakeven = 0

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    if (result.liquido > 0) {
      wins++
      totalWin += result.liquido
    } else if (result.liquido < 0) {
      totalLoss += Math.abs(result.liquido)
    } else {
      breakeven++
    }
  })

  const losses = closedTrades.length - wins - breakeven
  const decisive = wins + losses
  const percentage = decisive > 0 ? roundFloat((wins / decisive) * 100, 1) : 0
  const avgWin = wins > 0 ? roundFloat(totalWin / wins) : 0
  const avgLoss = losses > 0 ? roundFloat(totalLoss / losses) : 0

  return {
    percentage,
    wins,
    losses,
    breakeven,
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
 * Calcula o Máximo Drawdown (maior queda do pico ao fundo) com metadados
 * temporais úteis para revisão semanal.
 *
 * Campos retornados:
 *  - percentage, value, peak: máximo drawdown clássico.
 *  - peakDate: data (ISO date) do pico que originou o máximo DD.
 *  - valleyDate: data do fundo (ponto de máxima queda).
 *  - recoveryDate: data em que o saldo voltou ao peakValue (null se ainda em curso).
 *  - recoveryDays: dias entre valley e recovery (null se ainda em DD).
 *  - daysSinceValley: dias no drawdown atual (vale desde o último pico até hoje).
 *  - daysInCurrentDrawdown: alias explícito com a mesma semântica de daysSinceValley.
 *  - currentValleyDate: data do fundo do drawdown em curso (após o último pico).
 *  - currentDrawdown: valor absoluto do DD atual (saldo final vs último pico).
 *  - currentDrawdownPct: % do DD atual sobre o último pico.
 *  - inDrawdown: boolean — se ainda está em DD após o máximo registrado.
 *
 * @param {Array} trades - Lista de trades
 * @returns {Object}
 */
export const calculateMaxDrawdown = (trades, initialCapital = 0) => {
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
    return {
      percentage: 0,
      value: 0,
      peak: 0,
      peakDate: null,
      valleyDate: null,
      recoveryDate: null,
      recoveryDays: null,
      daysSinceValley: null,
      daysInCurrentDrawdown: null,
      currentValleyDate: null,
      currentDrawdown: 0,
      currentDrawdownPct: 0,
      inDrawdown: false
    }
  }

  // Helper para obter a data canônica de um trade (preferimos saída pois é quando o P&L se realiza)
  const tradeDate = (t) => {
    const raw = (t.datetime_saida || t.datetime_entrada || '').replace(' ', 'T')
    const d = new Date(raw)
    return isNaN(d.getTime()) ? null : d
  }

  let balance = initialCapital
  let peak = initialCapital
  let peakDate = null
  let maxDrawdown = 0
  let maxDDPeakValue = 0
  let maxDDPeakDate = null
  let maxDDValleyDate = null
  let maxDDValleyIndex = -1
  let currentValleyDate = null
  let currentValleyBalance = initialCapital

  closedTrades.forEach((t, idx) => {
    const result = calculateTradeResult(t)
    balance += result.liquido

    if (balance > peak) {
      peak = balance
      peakDate = tradeDate(t)
      currentValleyBalance = balance
      currentValleyDate = tradeDate(t)
    } else if (balance < currentValleyBalance) {
      currentValleyBalance = balance
      currentValleyDate = tradeDate(t)
    }

    const drawdown = peak - balance
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown
      maxDDPeakValue = peak
      maxDDPeakDate = peakDate
      maxDDValleyDate = tradeDate(t)
      maxDDValleyIndex = idx
    }
  })

  // Procurar recuperação: primeiro trade após o vale onde balance >= maxDDPeakValue
  let recoveryDate = null
  if (maxDDValleyIndex >= 0 && maxDDPeakValue > 0) {
    let runningBalance = initialCapital
    for (let i = 0; i < closedTrades.length; i++) {
      const r = calculateTradeResult(closedTrades[i])
      runningBalance += r.liquido
      if (i > maxDDValleyIndex && runningBalance >= maxDDPeakValue) {
        recoveryDate = tradeDate(closedTrades[i])
        break
      }
    }
  }

  const msPerDay = 24 * 60 * 60 * 1000
  const recoveryDays =
    recoveryDate && maxDDValleyDate
      ? Math.max(0, Math.round((recoveryDate - maxDDValleyDate) / msPerDay))
      : null

  // DD atual (vs último pico, não vs DD máximo)
  const currentDrawdown = peak - balance
  const currentDrawdownPct = peak > 0 ? roundFloat((currentDrawdown / peak) * 100, 1) : 0
  const inDrawdown = currentDrawdown > 0

  // Dias no drawdown atual: do vale após o último pico até o último trade
  const lastTradeDate = tradeDate(closedTrades[closedTrades.length - 1])
  const daysInCurrentDrawdown =
    inDrawdown && currentValleyDate && lastTradeDate
      ? Math.max(0, Math.round((lastTradeDate - currentValleyDate) / msPerDay))
      : null

  const percentage = peak > 0 ? roundFloat((maxDrawdown / peak) * 100, 1) : 0

  const toIso = (d) => (d instanceof Date ? d.toISOString() : null)

  return {
    percentage,
    value: roundFloat(maxDrawdown),
    peak: roundFloat(maxDDPeakValue || peak),
    peakDate: toIso(maxDDPeakDate),
    valleyDate: toIso(maxDDValleyDate),
    recoveryDate: toIso(recoveryDate),
    recoveryDays,
    daysSinceValley: daysInCurrentDrawdown,
    daysInCurrentDrawdown,
    currentValleyDate: toIso(currentValleyDate),
    currentDrawdown: roundFloat(currentDrawdown),
    currentDrawdownPct,
    inDrawdown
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
