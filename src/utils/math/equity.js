/**
 * Equity curve calculations
 * Cumulative balance and R-multiple curves over time
 */

import { roundFloat } from './core'
import { calculateTradeResult, calculateRMultiple } from './tradeResult'

/**
 * Calcula a curva de equity (patrimônio acumulado ao longo do tempo)
 * @param {Array} trades - Lista de trades
 * @param {number} initialCapital - Capital inicial (padrão 0)
 * @returns {{labels: Array, data: Array, grossData: Array, drawdownData: Array}}
 *   `data` = capital líquido acumulado; `grossData` = capital bruto acumulado
 */
export const calculateEquityCurve = (trades, initialCapital = 0) => {
  const closedTrades = trades
    .filter((t) => {
      const result = calculateTradeResult(t)
      return result.isFechado
    })
    .sort((a, b) => {
      // Ordena por data de saída (ou entrada se não houver datetime_saida)
      // Converte formato do banco 'YYYY-MM-DD HH:mm:ss' para ISO 'YYYY-MM-DDTHH:mm:ss'
      const dateStrA = (a.datetime_saida || a.datetime_entrada || '').replace(' ', 'T')
      const dateStrB = (b.datetime_saida || b.datetime_entrada || '').replace(' ', 'T')
      const dateA = new Date(dateStrA)
      const dateB = new Date(dateStrB)
      return dateA - dateB
    })

  if (closedTrades.length === 0) {
    return {
      labels: [],
      data: [],
      grossData: [],
      drawdownData: []
    }
  }

  const labels = []
  const data = []
  const grossData = []
  const drawdownData = []

  let balance = initialCapital
  let grossBalance = initialCapital
  let peak = initialCapital

  // Ponto inicial
  labels.push('Início')
  data.push(initialCapital)
  grossData.push(initialCapital)
  drawdownData.push(0)

  closedTrades.forEach((trade) => {
    const result = calculateTradeResult(trade)
    balance += result.liquido
    grossBalance += result.bruto

    // Atualiza o pico se necessário
    if (balance > peak) {
      peak = balance
    }

    // Calcula drawdown atual (negativo da queda desde o pico)
    const currentDrawdown = peak - balance

    // Formata label (data ou número do trade)
    // Converte formato do banco 'YYYY-MM-DD HH:mm:ss' para ISO 'YYYY-MM-DDTHH:mm:ss'
    const dateStr = (trade.datetime_saida || trade.datetime_entrada || '').replace(' ', 'T')
    const date = new Date(dateStr)
    let label

    // Verifica se a data é válida antes de formatar
    if (!isNaN(date.getTime())) {
      label = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    } else {
      // Fallback para índice do trade se a data for inválida
      label = `#${labels.length}`
    }

    labels.push(label)
    data.push(roundFloat(balance))
    grossData.push(roundFloat(grossBalance))
    let dd = roundFloat(-currentDrawdown) // Negativo para exibir abaixo do zero
    if (Object.is(dd, -0)) dd = 0
    drawdownData.push(dd)
  })

  return {
    labels,
    data,
    grossData,
    drawdownData
  }
}

/**
 * Calcula a curva de equity em R (R-Multiple acumulado) e drawdown em R desde o pico da curva.
 * Convenção de drawdown igual a {@link calculateEquityCurve}: valores negativos (queda vs pico).
 *
 * @param {Array} trades - Lista de trades
 * @returns {{labels: Array, data: Array, drawdownData: Array}}
 */
export const calculateEquityCurveInR = (trades) => {
  const closedTrades = trades
    .filter((t) => {
      const result = calculateTradeResult(t)
      return result.isFechado
    })
    .sort((a, b) => {
      const dateStrA = (a.datetime_saida || a.datetime_entrada || '').replace(' ', 'T')
      const dateStrB = (b.datetime_saida || b.datetime_entrada || '').replace(' ', 'T')
      const dateA = new Date(dateStrA)
      const dateB = new Date(dateStrB)
      return dateA - dateB
    })

  if (closedTrades.length === 0) {
    return {
      labels: [],
      data: [],
      drawdownData: []
    }
  }

  const labels = []
  const data = []
  const drawdownData = []

  let accumulatedR = 0
  let peakR = 0

  // Ponto inicial (equity 0, sem drawdown vs pico 0)
  labels.push('Início')
  data.push(0)
  drawdownData.push(0)

  closedTrades.forEach((trade) => {
    const rMultiple = calculateRMultiple(trade)

    // Se R-Multiple for inválido (ex: sem stop), consideramos 0 para a curva
    const rValue = rMultiple.isValid ? rMultiple.value : 0

    accumulatedR += rValue

    if (accumulatedR > peakR) {
      peakR = accumulatedR
    }

    const currentDrawdownR = peakR - accumulatedR
    let ddR = roundFloat(-currentDrawdownR, 2)
    if (Object.is(ddR, -0)) ddR = 0
    drawdownData.push(ddR)

    // Formata label
    const dateStr = (trade.datetime_saida || trade.datetime_entrada || '').replace(' ', 'T')
    const date = new Date(dateStr)
    let label

    if (!isNaN(date.getTime())) {
      label = date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    } else {
      label = `#${labels.length}`
    }

    labels.push(label)
    data.push(roundFloat(accumulatedR, 2))
  })

  return {
    labels,
    data,
    drawdownData
  }
}
