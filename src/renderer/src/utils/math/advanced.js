/**
 * Advanced trading metrics
 * Risk integrity, SQN, expectancy, risk of ruin, and setup analysis
 */

import { toSafeNumber, roundFloat, MAX_SAMPLE_SIZE } from './core'
import { isSeguiuPlanoNao, isSeguiuPlanoSim } from '@shared/trade/seguiuPlano.js'
import {
  calculateTradeResult,
  calculateRiskValue,
  calculateRMultiple,
  calculateEfficiencyIndex,
  calculateFinancialExcursions
} from './tradeResult'
import {
  calculateWinRate,
  calculateRiskReturnRatio,
  calculateProfitFactor,
  calculateMaxDrawdown
} from './statistics'

/**
 * Calcula a Integridade de Risco (Stop Violation)
 * Mede a disciplina em respeitar o stop loss.
 * Detecta a incapacidade de aceitar perdas (o "Erro Fatal").
 *
 * @param {Array} trades - Lista de trades
 * @param {number} tolerance - Tolerância para slippage (padrão 1.1 = 10% de slippage aceitável)
 * @returns {{percentage: number, violations: number, totalLosers: number}}
 */
export const calculateRiskIntegrity = (trades, tolerance = 1.1) => {
  // 1. Filtrar apenas trades perdedores (R < 0)
  const losingTrades = trades
    .map((t) => ({ ...t, rMultiple: calculateRMultiple(t) }))
    .filter((t) => t.rMultiple.isValid && t.rMultiple.value < 0)

  if (losingTrades.length === 0) {
    return { percentage: 100, violations: 0, totalLosers: 0 }
  }

  // 2. Contar violações (Perda excedeu o limite de tolerância)
  // Ex: Se stop era -1R e saiu com -1.5R, violou.
  // Limite é -1.1 (tolerando 10% de slippage)
  const limit = -Math.abs(tolerance)

  const violations = losingTrades.filter((t) => t.rMultiple.value < limit).length
  const respected = losingTrades.length - violations

  // 3. Calcular porcentagem de integridade
  const percentage = (respected / losingTrades.length) * 100

  return {
    percentage: roundFloat(percentage, 1),
    violations,
    totalLosers: losingTrades.length
  }
}

/**
 * Calcula o Breakeven de Custo (Cost Drag) em R
 * Quantos "R" o trader começa perdendo devido às taxas.
 *
 * @param {Array} trades - Lista de trades
 * @returns {number} Valor em R (ex: 0.05R)
 */
export const calculateBreakevenR = (trades) => {
  const eligible = trades.filter((t) => {
    const res = calculateTradeResult(t)
    return res.isFechado && calculateRiskValue(t) > 0
  })

  if (eligible.length === 0) return 0

  const totalCosts = eligible.reduce((sum, t) => {
    return sum + toSafeNumber(t.custo_operacional) + toSafeNumber(t.irrf_descontado)
  }, 0)

  const avgCost = totalCosts / eligible.length

  const riskValues = eligible.map((t) => calculateRiskValue(t))
  const avgRiskValue = riskValues.reduce((sum, r) => sum + r, 0) / riskValues.length

  if (avgRiskValue === 0) return 0

  return roundFloat(avgCost / avgRiskValue, 3)
}

/**
 * Calcula estatísticas agrupadas por Setup (Matriz de Setup)
 * Permite identificar quais estratégias têm melhor Expectativa Matemática.
 *
 * @param {Array} trades - Lista de trades
 * @returns {Array} Array de objetos ordenado por Expectativa (decrescente)
 */
export const calculateStatsBySetup = (trades) => {
  const groups = {}

  // 1. Agrupar trades por setup
  trades.forEach((trade) => {
    // Normaliza o nome do setup (minúsculas, sem espaços extras)
    // Se não tiver setup, usa "Sem Setup"
    const setupName = trade.setup ? trade.setup.trim() : 'Sem Setup'

    if (!groups[setupName]) {
      groups[setupName] = []
    }
    groups[setupName].push(trade)
  })

  // 2. Calcular estatísticas para cada grupo
  const stats = Object.keys(groups).map((setup) => {
    const groupTrades = groups[setup]

    const winRate = calculateWinRate(groupTrades)
    const expectancy = calculateExpectancyInR(groupTrades)
    const sqn = calculateSQN(groupTrades)
    const payoff = calculateRiskReturnRatio(groupTrades)

    let totalLiquido = 0
    groupTrades.forEach((t) => {
      const res = calculateTradeResult(t)
      if (res.isFechado) totalLiquido += res.liquido
    })

    return {
      setup,
      totalTrades: groupTrades.length,
      winRate: winRate.percentage,
      expectancy: expectancy.value,
      payoff: payoff,
      sqn: sqn.value,
      sqnClassification: sqn.classification,
      result: roundFloat(totalLiquido),
      tradesAnalisadosR: expectancy.tradesAnalisados
    }
  })

  // 3. Ordenar por Expectativa (do maior para o menor)
  return stats.sort((a, b) => b.expectancy - a.expectancy)
}

/**
 * Calcula estatísticas agrupadas por um campo genérico
 * Útil para contexto_mercado, estado_emocional, nota_execucao, etc.
 *
 * @param {Array} trades - Lista de trades
 * @param {string} field - Nome do campo a agrupar
 * @param {string} defaultValue - Valor padrão caso o campo esteja vazio
 * @returns {Array} Array de objetos com estatísticas por grupo
 */
export const calculateStatsByField = (trades, field, defaultValue = 'Não Informado') => {
  const groups = {}

  trades.forEach((trade) => {
    let fieldValue = trade[field]

    // Tratamento especial para nota_execucao (número)
    if (fieldValue !== null && fieldValue !== undefined && fieldValue !== '') {
      fieldValue = String(fieldValue).trim()
      if (field === 'nota_execucao') {
        fieldValue = `${fieldValue} Estrela${fieldValue !== '1' ? 's' : ''}`
      }
    } else {
      fieldValue = defaultValue
    }

    if (!groups[fieldValue]) {
      groups[fieldValue] = []
    }
    groups[fieldValue].push(trade)
  })

  const stats = Object.keys(groups).map((groupName) => {
    const groupTrades = groups[groupName]
    const winRate = calculateWinRate(groupTrades)
    const expectancy = calculateExpectancyInR(groupTrades)

    let totalLiquido = 0
    groupTrades.forEach((t) => {
      const res = calculateTradeResult(t)
      if (res.isFechado) totalLiquido += res.liquido
    })

    return {
      name: groupName,
      totalTrades: groupTrades.length,
      winRate: winRate.percentage,
      expectancy: expectancy.value,
      result: roundFloat(totalLiquido)
    }
  })

  // Ordenar por número de trades (decrescente)
  return stats.sort((a, b) => b.totalTrades - a.totalTrades)
}

/**
 * Calcula o Índice de Reflexão
 * Verifica se o trader escreve menos quando perde (evitação).
 * Compara a média de caracteres escritos em trades vencedores vs perdedores.
 *
 * @param {Array} trades - Lista de trades
 * @returns {{avgCharsWin: number, avgCharsLoss: number, ratio: number}}
 */
export const calculateReflectionIndex = (trades) => {
  const calculateTextLength = (trade) => {
    // Concatena campos de texto relevantes
    const text = [trade.contexto, trade.execucao, trade.aprendizado]
      .filter(Boolean) // Remove null/undefined/empty
      .join(' ')

    return text.length
  }

  const winners = trades.filter((t) => {
    const res = calculateTradeResult(t)
    return res.isFechado && res.liquido > 0
  })

  const losers = trades.filter((t) => {
    const res = calculateTradeResult(t)
    return res.isFechado && res.liquido < 0
  })

  const avgCharsWin =
    winners.length > 0
      ? winners.reduce((sum, t) => sum + calculateTextLength(t), 0) / winners.length
      : 0

  const avgCharsLoss =
    losers.length > 0
      ? losers.reduce((sum, t) => sum + calculateTextLength(t), 0) / losers.length
      : 0

  // Ratio = Média Perdedores / Média Vencedores
  // Se < 1, indica que escreve menos quando perde
  const ratio = avgCharsWin > 0 ? avgCharsLoss / avgCharsWin : 0

  return {
    avgCharsWin: roundFloat(avgCharsWin, 0),
    avgCharsLoss: roundFloat(avgCharsLoss, 0),
    ratio: roundFloat(ratio, 2)
  }
}

/**
 * Calcula a Expectativa Matemática em R (Van Tharp)
 * E = (ProbWin × AvgWinR) - (ProbLoss × AvgLossR)
 *
 * @param {Array} trades - Lista de trades
 * @returns {{value: number, isPositive: boolean, tradesAnalisados: number}}
 */
export const calculateExpectancyInR = (trades) => {
  // Filtra apenas trades válidos para análise em R
  const validTrades = trades
    .map((t) => ({ ...t, rMultiple: calculateRMultiple(t) }))
    .filter((t) => t.rMultiple.isValid)

  if (validTrades.length === 0) {
    return { value: 0, isPositive: false, tradesAnalisados: 0 }
  }

  const wins = validTrades.filter((t) => t.rMultiple.value > 0)
  const losses = validTrades.filter((t) => t.rMultiple.value < 0)

  const totalTrades = validTrades.length
  const probWin = wins.length / totalTrades
  const probLoss = losses.length / totalTrades

  const avgWinR =
    wins.length > 0 ? wins.reduce((sum, t) => sum + t.rMultiple.value, 0) / wins.length : 0

  const avgLossR =
    losses.length > 0
      ? Math.abs(losses.reduce((sum, t) => sum + t.rMultiple.value, 0) / losses.length)
      : 0

  const expectancy = probWin * avgWinR - probLoss * avgLossR

  return {
    value: roundFloat(expectancy, 2),
    isPositive: expectancy > 0,
    tradesAnalisados: validTrades.length
  }
}

/**
 * Calcula o System Quality Number (SQN - Van Tharp)
 * SQN = sqrt(N) × (Expectancy / StdDev)
 * Mede a qualidade e consistência do sistema de trading
 *
 * @param {Array} trades - Lista de trades
 * @returns {{value: number, classification: string, tradesAnalisados: number}}
 */
export const calculateSQN = (trades) => {
  const validTrades = trades
    .map((t) => ({ ...t, rMultiple: calculateRMultiple(t) }))
    .filter((t) => t.rMultiple.isValid)

  if (validTrades.length === 0) {
    return { value: 0, classification: 'Sem Dados', tradesAnalisados: 0 }
  }

  const rValues = validTrades.map((t) => t.rMultiple.value)

  // Limita N a MAX_SAMPLE_SIZE para evitar distorção em amostras muito grandes
  const n = Math.min(rValues.length, MAX_SAMPLE_SIZE)
  const sqrtN = Math.sqrt(n)

  // Calcula média (expectativa)
  const mean = rValues.reduce((sum, val) => sum + val, 0) / rValues.length

  // Calcula desvio padrão
  const variance = rValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / rValues.length
  const stdDev = Math.sqrt(variance)

  // Evita divisão por zero
  if (stdDev === 0) {
    return { value: 0, classification: 'Sem Variabilidade', tradesAnalisados: validTrades.length }
  }

  const sqn = sqrtN * (mean / stdDev)
  const sqnValue = roundFloat(sqn, 2)

  // Classificação segundo Van Tharp
  let classification = 'Abaixo da Média'
  if (sqnValue >= 5.0) classification = 'Santo Graal'
  else if (sqnValue >= 3.0) classification = 'Excelente'
  else if (sqnValue >= 2.6) classification = 'Bom'
  else if (sqnValue >= 2.0) classification = 'Médio'
  else if (sqnValue >= 1.6) classification = 'Pobre'

  return {
    value: sqnValue,
    classification,
    tradesAnalisados: validTrades.length
  }
}

/**
 * Coeficiente tipo Sharpe sobre R-múltiplos válidos (recorte atual).
 * Razão média amostral ÷ desvio padrão amostral (n−1). Não annualizado.
 *
 * @param {Array} trades
 * @returns {{
 *   value: number|null,
 *   meanR: number|null,
 *   stdR: number|null,
 *   n: number,
 *   isValid: boolean,
 *   invalidReason: 'insufficient_sample'|'zero_variance'|null
 * }}
 */
export const calculateSharpeLikeR = (trades) => {
  const rValues = trades
    .map((t) => calculateRMultiple(t))
    .filter((r) => r.isValid && r.value != null)
    .map((r) => r.value)

  const n = rValues.length
  if (n < 2) {
    return {
      value: null,
      meanR: n === 1 ? roundFloat(rValues[0], 3) : null,
      stdR: null,
      n,
      isValid: false,
      invalidReason: 'insufficient_sample'
    }
  }

  const mean = rValues.reduce((s, v) => s + v, 0) / n
  const variance =
    n > 1 ? rValues.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1) : 0
  const std = Math.sqrt(variance)

  if (std < 1e-9) {
    return {
      value: null,
      meanR: roundFloat(mean, 3),
      stdR: 0,
      n,
      isValid: false,
      invalidReason: 'zero_variance'
    }
  }

  const sharpe = mean / std

  return {
    value: roundFloat(sharpe, 2),
    meanR: roundFloat(mean, 3),
    stdR: roundFloat(std, 3),
    n,
    isValid: true,
    invalidReason: null
  }
}

/**
 * Calcula o Risco de Ruína (Risk of Ruin)
 * Probabilidade de perder uma porcentagem significativa da conta
 * Baseado na fórmula simplificada de Ralph Vince
 *
 * @param {Array} trades - Lista de trades
 * @param {number} capitalUnits - Número de unidades de risco até a ruína (padrão: 20 = 50% da conta)
 * @returns {{percentage: number, classification: string}}
 */
export const calculateRiskOfRuin = (trades, capitalUnits = 20) => {
  const expectancyR = calculateExpectancyInR(trades)

  if (expectancyR.tradesAnalisados === 0) {
    return { percentage: 0, classification: 'Sem Dados' }
  }

  // Se expectativa é negativa, o risco de ruína é praticamente 100%
  if (expectancyR.value <= 0) {
    return { percentage: 99.9, classification: 'Crítico' }
  }

  // Calcula desvio padrão dos R-Multiples
  const validTrades = trades
    .map((t) => ({ ...t, rMultiple: calculateRMultiple(t) }))
    .filter((t) => t.rMultiple.isValid)

  const rValues = validTrades.map((t) => t.rMultiple.value)
  const mean = rValues.reduce((sum, val) => sum + val, 0) / rValues.length
  const variance = rValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / rValues.length
  const stdDev = Math.sqrt(variance)

  // Edge = Expectativa / Desvio Padrão
  const edge = stdDev > 0 ? expectancyR.value / stdDev : 0

  // Fórmula simplificada: RoR = ((1 - Edge) / (1 + Edge))^CapitalUnits
  const ror = Math.pow((1 - edge) / (1 + edge), capitalUnits)
  const rorPercentage = roundFloat(ror * 100, 2)

  // Classificação
  let classification = 'Seguro'
  if (rorPercentage >= 10) classification = 'Crítico'
  else if (rorPercentage >= 5) classification = 'Alto'
  else if (rorPercentage >= 1) classification = 'Moderado'

  return {
    percentage: rorPercentage,
    classification
  }
}

/**
 * Calcula estatísticas direcionais (Compradores vs Vendedores)
 * @param {Array} trades - Lista de trades
 * @returns {{long: Object, short: Object}}
 */
export const calculateDirectionalStats = (trades) => {
  const closedTrades = trades.filter((t) => {
    const result = calculateTradeResult(t)
    return result.isFechado
  })

  const stats = {
    long: { count: 0, wins: 0, losses: 0, breakeven: 0, result: 0, totalWins: 0, totalLosses: 0 },
    short: { count: 0, wins: 0, losses: 0, breakeven: 0, result: 0, totalWins: 0, totalLosses: 0 }
  }

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    const isLong = t.tipo_operacao === 'Compra'
    const target = isLong ? stats.long : stats.short

    target.count++
    target.result += result.liquido

    if (result.liquido > 0) {
      target.wins++
      target.totalWins += result.liquido
    } else if (result.liquido < 0) {
      target.losses++
      target.totalLosses += Math.abs(result.liquido)
    } else {
      target.breakeven++
    }
  })

  const withWinRate = (side) => {
    const decisive = side.wins + side.losses
    const winRate = decisive > 0 ? roundFloat((side.wins / decisive) * 100, 1) : 0
    return {
      ...side,
      result: roundFloat(side.result),
      totalWins: roundFloat(side.totalWins),
      totalLosses: roundFloat(side.totalLosses),
      winRate
    }
  }

  return {
    long: withWinRate(stats.long),
    short: withWinRate(stats.short)
  }
}

/**
 * Calcula a Eficiência Média (Average Efficiency Index)
 * Média do IEC de todos os trades válidos (com alvo definido)
 *
 * @param {Array} trades - Lista de trades
 * @returns {{value: number, tradesAnalisados: number, classification: string}}
 */
export const calculateAverageEfficiency = (trades) => {
  const validTrades = trades.map((t) => calculateEfficiencyIndex(t)).filter((iec) => iec.isValid)

  if (validTrades.length === 0) {
    return { value: 0, tradesAnalisados: 0, classification: 'Sem Dados' }
  }

  const totalEfficiency = validTrades.reduce((sum, item) => sum + item.value, 0)
  const avgEfficiency = roundFloat(totalEfficiency / validTrades.length, 1)

  let classification = 'Ruim'
  if (avgEfficiency >= 90) classification = 'Excelente'
  else if (avgEfficiency >= 75) classification = 'Bom'
  else if (avgEfficiency >= 50) classification = 'Regular'

  return {
    value: avgEfficiency,
    tradesAnalisados: validTrades.length,
    classification
  }
}

/**
 * Calcula a Aderência ao Plano
 * Mede com que frequência o trader segue seu próprio plano de trading,
 * e compara a performance entre trades com e sem aderência.
 *
 * @param {Array} trades - Lista de trades
 * @returns {{
 *   percentage: number,        - % de trades onde seguiu o plano
 *   followed: number,          - Qtd trades que seguiu o plano
 *   notFollowed: number,       - Qtd trades que NÃO seguiu
 *   totalWithData: number,     - Total de trades com dados preenchidos
 *   totalWithoutData: number,  - Total de trades sem informação
 *   winRateFollowed: number,   - Win rate quando seguiu o plano (%)
 *   winRateNotFollowed: number,- Win rate quando NÃO seguiu (%)
 *   avgResultFollowed: number, - Resultado médio R$ quando seguiu
 *   avgResultNotFollowed: number, - Resultado médio R$ quando NÃO seguiu
 *   hasData: boolean           - Se há dados suficientes para exibir
 * }}
 */
export const calculatePlanAdherence = (trades) => {
  // Filtra apenas trades fechados
  const closedTrades = trades.filter((t) => {
    const res = calculateTradeResult(t)
    return res.isFechado
  })

  // Separa trades com dados de aderência preenchidos
  const withData = closedTrades.filter(
    (t) => t.seguiu_plano !== null && t.seguiu_plano !== undefined
  )
  const withoutData = closedTrades.length - withData.length

  if (withData.length === 0) {
    return {
      percentage: 0,
      followed: 0,
      notFollowed: 0,
      totalWithData: 0,
      totalWithoutData: withoutData,
      winRateFollowed: 0,
      winRateNotFollowed: 0,
      avgResultFollowed: 0,
      avgResultNotFollowed: 0,
      hasData: false
    }
  }

  const followed = withData.filter((t) => isSeguiuPlanoSim(t.seguiu_plano))
  const notFollowed = withData.filter((t) => isSeguiuPlanoNao(t.seguiu_plano))

  // % aderência
  const percentage = roundFloat((followed.length / withData.length) * 100, 1)

  // Win rate de cada grupo
  const calcGroupWinRate = (group) => {
    if (group.length === 0) return 0
    const wins = group.filter((t) => {
      const res = calculateTradeResult(t)
      return res.liquido > 0
    }).length
    return roundFloat((wins / group.length) * 100, 1)
  }

  // Resultado médio de cada grupo
  const calcGroupAvgResult = (group) => {
    if (group.length === 0) return 0
    const total = group.reduce((sum, t) => {
      const res = calculateTradeResult(t)
      return sum + res.liquido
    }, 0)
    return roundFloat(total / group.length)
  }

  return {
    percentage,
    followed: followed.length,
    notFollowed: notFollowed.length,
    totalWithData: withData.length,
    totalWithoutData: withoutData,
    winRateFollowed: calcGroupWinRate(followed),
    winRateNotFollowed: calcGroupWinRate(notFollowed),
    avgResultFollowed: calcGroupAvgResult(followed),
    avgResultNotFollowed: calcGroupAvgResult(notFollowed),
    hasData: true
  }
}

/**
 * Calcula todas as estatísticas incluindo as novas métricas essenciais
 * @param {Array} trades - Lista de trades
 * @returns {Object} Objeto com todas as estatísticas
 */
export const calculateAllStatsExtended = (trades) => {
  return {
    // Métricas Core
    winRate: calculateWinRate(trades),
    profitFactor: calculateProfitFactor(trades),
    maxDrawdown: calculateMaxDrawdown(trades),
    riskReturnRatio: calculateRiskReturnRatio(trades),

    // Métricas Avançadas (Risco & Eficiência)
    expectancyR: calculateExpectancyInR(trades),
    sqn: calculateSQN(trades),
    riskOfRuin: calculateRiskOfRuin(trades),
    riskIntegrity: calculateRiskIntegrity(trades),
    efficiencyIndex: calculateAverageEfficiency(trades),
    breakevenR: calculateBreakevenR(trades),
    planAdherence: calculatePlanAdherence(trades),

    // Análise Comportamental & Contexto
    reflectionIndex: calculateReflectionIndex(trades),
    statsBySetup: calculateStatsBySetup(trades),
    directionalStats: calculateDirectionalStats(trades)
  }
}

/**
 * Calcula estatísticas agrupadas por hora do dia (baseado em datetime_entrada)
 */
export const calculateStatsByHour = (trades) => {
  const groups = {}

  trades.forEach((trade) => {
    if (!trade.datetime_entrada) return

    // Tenta extrair a hora (0-23)
    try {
      const date = new Date(trade.datetime_entrada)
      if (isNaN(date.getTime())) return

      // Formatar como "09:00 - 10:00"
      const hour = date.getHours()
      const hourLabel = `${hour.toString().padStart(2, '0')}:00`

      if (!groups[hourLabel]) {
        groups[hourLabel] = []
      }
      groups[hourLabel].push(trade)
    } catch {
      // Data inválida
    }
  })

  const stats = Object.keys(groups).map((hourLabel) => {
    const groupTrades = groups[hourLabel]
    const winRate = calculateWinRate(groupTrades)
    const expectancy = calculateExpectancyInR(groupTrades)

    let totalLiquido = 0
    groupTrades.forEach((t) => {
      const res = calculateTradeResult(t)
      if (res.isFechado) totalLiquido += res.liquido
    })

    return {
      name: hourLabel,
      totalTrades: groupTrades.length,
      winRate: winRate.percentage,
      expectancy: expectancy.value,
      result: roundFloat(totalLiquido)
    }
  })

  // Ordenar por ordem cronológica (00:00 até 23:00)
  return stats.sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Calcula estatísticas agrupadas por dia da semana (Segunda a Sexta)
 */
export const calculateStatsByDayOfWeek = (trades) => {
  const groups = {
    'Segunda-feira': [],
    'Terça-feira': [],
    'Quarta-feira': [],
    'Quinta-feira': [],
    'Sexta-feira': []
  }

  const dayNames = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado'
  ]

  trades.forEach((trade) => {
    if (!trade.datetime_entrada) return

    try {
      const date = new Date(trade.datetime_entrada)
      if (isNaN(date.getTime())) return

      const dayName = dayNames[date.getDay()]

      // Apenas dias úteis para trading normal
      if (groups[dayName] !== undefined) {
        groups[dayName].push(trade)
      }
    } catch {
      // Data inválida
    }
  })

  const stats = Object.keys(groups)
    .map((dayName) => {
      const groupTrades = groups[dayName]

      // Ignorar dias sem trades
      if (groupTrades.length === 0) return null

      const winRate = calculateWinRate(groupTrades)
      const expectancy = calculateExpectancyInR(groupTrades)

      let totalLiquido = 0
      groupTrades.forEach((t) => {
        const res = calculateTradeResult(t)
        if (res.isFechado) totalLiquido += res.liquido
      })

      return {
        name: dayName,
        totalTrades: groupTrades.length,
        winRate: winRate.percentage,
        expectancy: expectancy.value,
        result: roundFloat(totalLiquido)
      }
    })
    .filter(Boolean)

  return stats
}

/**
 * Calcula a matriz dia × hora para o heatmap.
 *
 * Retorna:
 *  - cells: matriz 5×N (dias úteis × horas presentes) com { totalTrades, expectancy, result, winRate }.
 *  - hours: lista ordenada de horas presentes (ex.: ['09:00', '10:00', ...]).
 *  - days: lista de dias úteis com algum trade.
 *  - bounds: { minExpectancy, maxExpectancy } para normalizar a escala de cor.
 */
export const calculateStatsByDayHour = (trades) => {
  const dayNames = [
    'Domingo',
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira',
    'Sábado'
  ]
  const businessDays = [
    'Segunda-feira',
    'Terça-feira',
    'Quarta-feira',
    'Quinta-feira',
    'Sexta-feira'
  ]

  // Bucket: dia → hora → array de trades
  const buckets = {}
  for (const d of businessDays) buckets[d] = {}
  const hoursPresent = new Set()

  trades.forEach((trade) => {
    if (!trade.datetime_entrada) return
    try {
      const date = new Date(trade.datetime_entrada)
      if (isNaN(date.getTime())) return

      const dayName = dayNames[date.getDay()]
      if (!buckets[dayName]) return // ignora fins de semana

      const hour = date.getHours()
      const hourLabel = `${hour.toString().padStart(2, '0')}:00`

      if (!buckets[dayName][hourLabel]) buckets[dayName][hourLabel] = []
      buckets[dayName][hourLabel].push(trade)
      hoursPresent.add(hourLabel)
    } catch {
      // data inválida
    }
  })

  const hours = Array.from(hoursPresent).sort()
  const days = businessDays.filter((d) => Object.keys(buckets[d]).length > 0)

  let minExpectancy = Infinity
  let maxExpectancy = -Infinity

  const cells = days.map((day) =>
    hours.map((hour) => {
      const cellTrades = buckets[day][hour] || []
      if (cellTrades.length === 0) {
        return null
      }
      const winRate = calculateWinRate(cellTrades)
      const expectancy = calculateExpectancyInR(cellTrades)
      let totalLiquido = 0
      cellTrades.forEach((t) => {
        const res = calculateTradeResult(t)
        if (res.isFechado) totalLiquido += res.liquido
      })

      const expValue = Number(expectancy.value) || 0
      if (expValue < minExpectancy) minExpectancy = expValue
      if (expValue > maxExpectancy) maxExpectancy = expValue

      return {
        totalTrades: cellTrades.length,
        winRate: winRate.percentage,
        expectancy: expValue,
        result: roundFloat(totalLiquido)
      }
    })
  )

  // Se não houve nenhuma célula com dados, devolve bounds neutros
  if (!Number.isFinite(minExpectancy)) {
    minExpectancy = 0
    maxExpectancy = 0
  }

  return {
    days,
    hours,
    cells,
    bounds: { minExpectancy, maxExpectancy }
  }
}

/**
 * Agrupa MFE e MAE para calcular médias financeiras
 * @param {Array} trades
 */
export const calculateAverageExcursions = (trades) => {
  const closedTrades = trades.filter((t) => calculateTradeResult(t).isFechado)

  const mfeTrades = closedTrades.filter((t) => t.mfe > 0)
  const maeTrades = closedTrades.filter((t) => t.mae > 0)

  let totalMfeFinancial = 0
  mfeTrades.forEach((t) => {
    const { mfeFinancial } = calculateFinancialExcursions(t)
    totalMfeFinancial += mfeFinancial
  })

  let totalMaeFinancial = 0
  maeTrades.forEach((t) => {
    const { maeFinancial } = calculateFinancialExcursions(t)
    totalMaeFinancial += maeFinancial
  })

  const avgMfe = mfeTrades.length > 0 ? totalMfeFinancial / mfeTrades.length : 0
  const avgMae = maeTrades.length > 0 ? totalMaeFinancial / maeTrades.length : 0

  return {
    avgMfe: roundFloat(avgMfe, 2),
    avgMae: roundFloat(avgMae, 2),
    mfeCount: mfeTrades.length,
    maeCount: maeTrades.length
  }
}
