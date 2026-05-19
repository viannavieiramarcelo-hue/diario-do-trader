/**
 * Streak calculations and Calmar Ratio
 * Win/loss streaks analysis and risk-adjusted returns
 */

import { roundFloat } from './core'
import { calculateTradeResult } from './tradeResult'

/**
 * Calcula a sequência esperada de perdas consecutivas (binomial)
 * Com 95% de confiança, máximo esperado é: criticalLevel
 *
 * @param {number} winRate - Taxa de acerto (0-1)
 * @returns {number} Número máximo esperado de perdas consecutivas
 */
export const calculateExpectedStreak = (winRate) => {
  // Evita divisão por zero ou log de zero
  if (winRate <= 0 || winRate >= 1) return 0

  const lossRate = 1 - winRate

  // Probabilidade de N perdidas consecutivas com 95% de confiança
  const criticalLevel = Math.ceil(Math.log(0.05) / Math.log(lossRate))

  return criticalLevel
}

/**
 * Calcula a Sequência de Ganhos/Perdas Consecutivas
 * Analisa padrões de wins e losses para identificar streaks
 *
 * @param {Array} trades - Lista de trades ordenados por data
 * @param {number} currentWinRate - Taxa de acerto atual (0-100)
 * @returns {{
 *   avgWinStreak: string,
 *   avgLossStreak: string,
 *   maxWinStreak: number,
 *   maxLossStreak: number,
 *   currentStreak: { type: 'win'|'loss'|null, length: number } — breakeven quebra a sequência,
 *   expectedMaxLossStreak: number,
 *   isNormal: boolean
 * }}
 */
export const calculateStreaks = (trades, currentWinRate = 50) => {
  // Filtra apenas trades fechados e ordena por data
  const closedTrades = trades
    .filter((t) => {
      const result = calculateTradeResult(t)
      return result.isFechado
    })
    .sort((a, b) => {
      const dateStrA = (a.datetime_saida || a.datetime_entrada || '').replace(' ', 'T')
      const dateStrB = (b.datetime_saida || b.datetime_entrada || '').replace(' ', 'T')
      return new Date(dateStrA) - new Date(dateStrB)
    })

  // Retorna valores padrão se não houver trades
  if (closedTrades.length === 0) {
    return {
      avgWinStreak: '0',
      avgLossStreak: '0',
      maxWinStreak: 0,
      maxLossStreak: 0,
      currentStreak: { type: null, length: 0 },
      expectedMaxLossStreak: 0,
      isNormal: true
    }
  }

  const streaks = {
    winStreaks: [],
    lossStreaks: []
  }

  let currentType = null
  let currentLength = 0

  const flushStreak = () => {
    if (currentType === null || currentLength === 0) return
    if (currentType === 'win') streaks.winStreaks.push(currentLength)
    else streaks.lossStreaks.push(currentLength)
    currentType = null
    currentLength = 0
  }

  closedTrades.forEach((trade) => {
    const result = calculateTradeResult(trade)
    let outcome = 'breakeven'
    if (result.liquido > 0) outcome = 'win'
    else if (result.liquido < 0) outcome = 'loss'

    if (outcome === 'breakeven') {
      flushStreak()
      return
    }

    if (currentType === null) {
      currentType = outcome
      currentLength = 1
    } else if (currentType === outcome) {
      currentLength++
    } else {
      flushStreak()
      currentType = outcome
      currentLength = 1
    }
  })

  // Streak em andamento (para máximos históricos inclui a atual)
  if (currentType !== null && currentLength > 0) {
    if (currentType === 'win') streaks.winStreaks.push(currentLength)
    else streaks.lossStreaks.push(currentLength)
  }

  // Calcula médias
  const avgWinStreak =
    streaks.winStreaks.length > 0
      ? streaks.winStreaks.reduce((a, b) => a + b, 0) / streaks.winStreaks.length
      : 0

  const avgLossStreak =
    streaks.lossStreaks.length > 0
      ? streaks.lossStreaks.reduce((a, b) => a + b, 0) / streaks.lossStreaks.length
      : 0

  // Estatística esperada (binomial) - converte winRate de % para decimal
  const winRateDecimal = currentWinRate / 100
  const expectedMaxLossStreak = calculateExpectedStreak(winRateDecimal)

  // Max streaks
  const maxWinStreak = streaks.winStreaks.length > 0 ? Math.max(...streaks.winStreaks) : 0
  const maxLossStreak = streaks.lossStreaks.length > 0 ? Math.max(...streaks.lossStreaks) : 0

  return {
    avgWinStreak: avgWinStreak.toFixed(2),
    avgLossStreak: avgLossStreak.toFixed(2),
    maxWinStreak,
    maxLossStreak,
    currentStreak: {
      type: currentType,
      length: currentType ? currentLength : 0
    },
    expectedMaxLossStreak,
    isNormal: maxLossStreak <= expectedMaxLossStreak
  }
}

/**
 * Calcula o Calmar Ratio (retorno anualizado / max drawdown)
 * Mede a qualidade do retorno em relação ao risco de drawdown
 *
 * @param {Array} trades - Lista de trades ordenados por data
 * @returns {{
 *   annualizedReturn: number,
 *   maxDrawdownPercentage: number,
 *   calmarRatio: number,
 *   months: number,
 *   totalProfit: number,
 *   classification: string
 * }}
 */
export const calculateCalmarRatio = (trades, initialCapital = 0) => {
  // Filtra trades fechados e ordena por data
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
      annualizedReturn: 0,
      maxDrawdownPercentage: 0,
      calmarRatio: 0,
      months: 0,
      totalProfit: 0,
      classification: 'Sem Dados'
    }
  }

  // Calcular lucro total
  const totalProfit = closedTrades.reduce((sum, t) => {
    const result = calculateTradeResult(t)
    return sum + result.liquido
  }, 0)

  // Obter data do primeiro trade
  const firstTradeDate = new Date(closedTrades[0].datetime_entrada.replace(' ', 'T'))
  const endDate = new Date()

  // Calcular meses decorridos
  const months = Math.max(
    1,
    (endDate.getFullYear() - firstTradeDate.getFullYear()) * 12 +
      (endDate.getMonth() - firstTradeDate.getMonth())
  )

  // Retorno anualizado (R$)
  const annualizedReturn = (totalProfit / months) * 12

  // Calcular Max Drawdown em R$ (absoluto) e % (para exibição)
  let peak = initialCapital
  let maxDDAbsolute = 0
  let maxDDPercentage = 0
  let balance = initialCapital

  closedTrades.forEach((trade) => {
    const result = calculateTradeResult(trade)
    balance += result.liquido
    if (balance > peak) peak = balance
    if (peak > 0) {
      const ddAbsolute = peak - balance
      const ddPercentage = (ddAbsolute / peak) * 100
      if (ddAbsolute > maxDDAbsolute) maxDDAbsolute = ddAbsolute
      if (ddPercentage > maxDDPercentage) maxDDPercentage = ddPercentage
    }
  })

  const maxDrawdownPercentage = roundFloat(maxDDPercentage, 2)

  // Calmar Ratio = Retorno Anualizado (R$) / Max Drawdown (R$)
  // Ambos na mesma unidade para resultado matematicamente correto
  const calmarRatio = maxDDAbsolute > 0 ? roundFloat(annualizedReturn / maxDDAbsolute, 2) : 0

  // Classificação do Calmar Ratio
  let classification = 'Ruim'
  if (calmarRatio >= 3) classification = 'Excelente'
  else if (calmarRatio >= 2) classification = 'Muito Bom'
  else if (calmarRatio >= 1) classification = 'Bom'
  else if (calmarRatio >= 0.5) classification = 'Moderado'

  return {
    annualizedReturn: roundFloat(annualizedReturn),
    maxDrawdownPercentage,
    calmarRatio,
    months,
    totalProfit: roundFloat(totalProfit),
    classification
  }
}
