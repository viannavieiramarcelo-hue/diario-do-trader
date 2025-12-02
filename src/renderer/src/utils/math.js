import { GAUGE_MAX_VALUE, MAX_SAMPLE_SIZE } from '../utils/constants'

/**
 * Converte string ou number para float seguro.
 * Resolve problemas de vírgula vs ponto.
 */
export const toSafeNumber = (val) => {
  if (val === '' || val === null || val === undefined) return 0
  if (typeof val === 'number') return val
  // Troca vírgula por ponto se necessário e converte
  const num = parseFloat(val.toString().replace(',', '.'))
  // Normaliza -0 para 0 (edge case do JavaScript)
  return isNaN(num) ? 0 : num === 0 ? 0 : num
}

/**
 * Resolve imprecisões de ponto flutuante (IEEE 754).
 * Ex: 0.1 + 0.2 -> 0.3 (e não 0.300000004)
 * @param {number} val Valor
 * @param {number} precision Casas decimais (padrão 2)
 */
export const roundFloat = (val, precision = 2) => {
  const factor = Math.pow(10, precision)
  // Corrigido: usar apenas Math.round para evitar problemas com negativos
  return Math.round(val * factor) / factor
}

/**
 * Calcula o resultado financeiro de um trade.
 */
export const calculateTradeResult = (trade) => {
  const {
    preco_entrada,
    preco_saida,
    qtd_contratos,
    valor_tick,
    tipo_operacao,
    custo_operacional,
    irrf_descontado
  } = trade

  // Se não saiu, não tem resultado fechado
  if (!preco_saida) return { pontos: 0, bruto: 0, liquido: 0, isFechado: false }

  const pEntrada = toSafeNumber(preco_entrada)
  const pSaida = toSafeNumber(preco_saida)
  const qtd = toSafeNumber(qtd_contratos)
  const tickVal = toSafeNumber(valor_tick)
  const custos = toSafeNumber(custo_operacional) + toSafeNumber(irrf_descontado)

  const multiplier = tipo_operacao === 'Compra' ? 1 : -1

  // Cálculo seguro
  const pontos = roundFloat((pSaida - pEntrada) * multiplier)
  const bruto = roundFloat(pontos * tickVal * qtd)
  const liquido = roundFloat(bruto - custos)

  return {
    pontos,
    bruto,
    liquido,
    isFechado: true
  }
}

export const formatCurrency = (val) => {
  // Proteção contra valores nulos ou indefinidos
  if (val === undefined || val === null || val === '') return '-'
  // Garante que seja número antes de formatar
  // Substitui espaço não-quebrável (U+00A0) por espaço normal
  return Number(val)
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    .replace(/\u00A0/g, ' ')
}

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
    .sort((a, b) => new Date(a.data_abertura) - new Date(b.data_abertura))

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
 * Calcula todas as estatísticas de uma vez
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

/**
 * Calcula a curva de equity (patrimônio acumulado ao longo do tempo)
 * @param {Array} trades - Lista de trades
 * @param {number} initialCapital - Capital inicial (padrão 0)
 * @returns {{labels: Array, data: Array, drawdownData: Array}}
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
      drawdownData: []
    }
  }

  const labels = []
  const data = []
  const drawdownData = []

  let balance = initialCapital
  let peak = initialCapital

  // Ponto inicial
  labels.push('Início')
  data.push(initialCapital)
  drawdownData.push(0)

  closedTrades.forEach((trade) => {
    const result = calculateTradeResult(trade)
    balance += result.liquido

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
    drawdownData.push(roundFloat(-currentDrawdown)) // Negativo para exibir abaixo do zero
  })

  return {
    labels,
    data,
    drawdownData
  }
}

/**
 * Calcula a curva de equity em R (R-Multiple acumulado)
 * @param {Array} trades - Lista de trades
 * @returns {{labels: Array, data: Array}}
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
      data: []
    }
  }

  const labels = []
  const data = []

  let accumulatedR = 0

  // Ponto inicial
  labels.push('Início')
  data.push(0)

  closedTrades.forEach((trade) => {
    const rMultiple = calculateRMultiple(trade)
    
    // Se R-Multiple for inválido (ex: sem stop), consideramos 0 para a curva
    const rValue = rMultiple.isValid ? rMultiple.value : 0
    
    accumulatedR += rValue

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
    data
  }
}

/**
 * Calcula o valor financeiro do risco (R) de um trade.
 * R_valor = |Entrada - Stop| * Quantidade
 * @param {Object} trade - Objeto do trade
 * @returns {number} Valor financeiro do risco
 */
export const calculateRiskValue = (trade) => {
  const riskPerShare = Math.abs(toSafeNumber(trade.preco_entrada) - toSafeNumber(trade.preco_stop))
  const totalRisk = riskPerShare * toSafeNumber(trade.qtd_contratos)
  return roundFloat(totalRisk)
}

// ============================================================================
// NOVAS MÉTRICAS ESSENCIAIS (Essencialismo em Trading)
// ============================================================================

/**
 * Calcula o R-Multiple de um trade (Padronização de Risco)
 * Traduz o resultado financeiro em unidades de risco, permitindo comparação justa entre trades
 *
 * @param {Object} trade - Trade individual
 * @returns {{value: number|null, isValid: boolean}} R-Multiple ou null se inválido
 */
export const calculateRMultiple = (trade) => {
  const result = calculateTradeResult(trade)

  // Validações: trade precisa estar fechado e ter stop loss
  if (!result.isFechado || !trade.preco_stop) {
    return { value: null, isValid: false }
  }

  const riskValue = calculateRiskValue(trade)

  // Evita divisão por zero
  if (riskValue === 0) {
    return { value: null, isValid: false }
  }

  // R-Múltiplo Líquido = Resultado Líquido / Risco em Dinheiro
  // Isso remove a ilusão de competência causada por custos operacionais
  const rMultiple = result.liquido / riskValue

  return {
    value: roundFloat(rMultiple, 2),
    isValid: true
  }
}

/**
 * Calcula o Índice de Eficiência de Captura (IEC)
 * Mede a discrepância entre a intenção (Alvo) e a realidade (Saída Líquida).
 * IEC = (R_realizado / R_planejado) * 100
 *
 * @param {Object} trade - Trade individual
 * @returns {{value: number|null, isValid: boolean}} IEC ou null se inválido
 */
export const calculateEfficiencyIndex = (trade) => {
  // 1. Obter R_realizado (Líquido)
  const rRealizado = calculateRMultiple(trade)
  if (!rRealizado.isValid) {
    return { value: null, isValid: false }
  }

  // 2. Calcular R_planejado (Bruto, baseado no gráfico)
  // R_planejado = |Alvo - Entrada| / |Entrada - Stop|
  const entrada = toSafeNumber(trade.preco_entrada)
  const alvo = toSafeNumber(trade.preco_alvo)
  const stop = toSafeNumber(trade.preco_stop)

  // Validação: precisa ter alvo definido
  if (!trade.preco_alvo || alvo === 0) {
    return { value: null, isValid: false }
  }

  const riscoGrafico = Math.abs(entrada - stop)
  if (riscoGrafico === 0) {
    return { value: null, isValid: false }
  }

  const retornoPlanejado = Math.abs(alvo - entrada)
  const rPlanejado = retornoPlanejado / riscoGrafico

  if (rPlanejado === 0) {
    return { value: null, isValid: false }
  }

  // 3. Calcular IEC
  const iec = (rRealizado.value / rPlanejado) * 100

  return {
    value: roundFloat(iec, 1),
    isValid: true
  }
}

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
  if (trades.length === 0) return 0

  // 1. Somar custos totais e calcular média
  const totalCosts = trades.reduce((sum, t) => {
    return sum + toSafeNumber(t.custo_operacional) + toSafeNumber(t.irrf_descontado)
  }, 0)
  
  const avgCost = totalCosts / trades.length

  // 2. Calcular média financeira do valor de 1R
  const riskValues = trades
    .map((t) => calculateRiskValue(t))
    .filter((r) => r > 0)

  if (riskValues.length === 0) return 0

  const avgRiskValue = riskValues.reduce((sum, r) => sum + r, 0) / riskValues.length

  if (avgRiskValue === 0) return 0

  // 3. Cost Drag = Média Custos / Média R$ de 1R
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

    return {
      setup,
      totalTrades: groupTrades.length,
      winRate: winRate.percentage,
      expectancy: expectancy.value,
      sqn: sqn.value,
      sqnClassification: sqn.classification
    }
  })

  // 3. Ordenar por Expectativa (do maior para o menor)
  return stats.sort((a, b) => b.expectancy - a.expectancy)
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
    const text = [
      trade.narrativa,
      trade.licoes,
      trade.o_que_funcionou,
      trade.o_que_melhorar
    ]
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
 * Calcula o Gain-to-Pain Ratio (Jack Schwager)
 * GTP = Σ(Lucros) / |Σ(Perdas)|
 * Superior ao Sharpe Ratio para traders individuais (não penaliza volatilidade positiva)
 *
 * @param {Array} trades - Lista de trades
 * @returns {{value: number, classification: string}}
 */
export const calculateGainToPain = (trades) => {
  const closedTrades = trades.filter((t) => {
    const result = calculateTradeResult(t)
    return result.isFechado
  })

  if (closedTrades.length === 0) {
    return { value: 0, classification: 'Sem Dados' }
  }

  let totalGain = 0
  let totalPain = 0

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    if (result.liquido > 0) {
      totalGain += result.liquido
    } else if (result.liquido < 0) {
      totalPain += Math.abs(result.liquido)
    }
  })

  // Se não há perdas, retorna infinito (perfeito)
  if (totalPain === 0) {
    return {
      value: totalGain > 0 ? GAUGE_MAX_VALUE : 0,
      classification: totalGain > 0 ? 'Perfeito' : 'Sem Dados'
    }
  }

  const gtp = totalGain / totalPain
  const gtpValue = roundFloat(gtp, 2)

  // Classificação
  let classification = 'Ruim'
  if (gtpValue >= 2.0) classification = 'Excelente'
  else if (gtpValue >= 1.5) classification = 'Bom'
  else if (gtpValue >= 1.0) classification = 'Aceitável'

  return {
    value: gtpValue,
    classification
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
    long: { count: 0, wins: 0, losses: 0, result: 0 },
    short: { count: 0, wins: 0, losses: 0, result: 0 }
  }

  closedTrades.forEach((t) => {
    const result = calculateTradeResult(t)
    const isLong = t.tipo_operacao === 'Compra'
    const target = isLong ? stats.long : stats.short

    target.count++
    target.result += result.liquido

    if (result.liquido > 0) {
      target.wins++
    } else if (result.liquido < 0) {
      target.losses++
    }
  })

  return {
    long: {
      ...stats.long,
      result: roundFloat(stats.long.result)
    },
    short: {
      ...stats.short,
      result: roundFloat(stats.short.result)
    }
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

    // Métricas Avançadas
    expectancyR: calculateExpectancyInR(trades),
    riskOfRuin: calculateRiskOfRuin(trades),
    directionalStats: calculateDirectionalStats(trades)
  }
}
