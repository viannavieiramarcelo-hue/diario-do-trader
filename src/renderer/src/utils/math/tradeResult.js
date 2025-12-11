/**
 * Trade result calculation utilities
 * Functions for calculating trade results, R-multiples, and efficiency
 */

import { toSafeNumber, roundFloat } from './core'

/**
 * Calcula o resultado financeiro de um trade.
 *
 * @param {Object} trade - Objeto do trade
 * @returns {{
 *   pontos: number,
 *   bruto: number,
 *   liquido: number,
 *   liquidoFiscal: number,
 *   isFechado: boolean
 * }}
 *
 * Propriedades de resultado:
 * - `liquido`: Resultado após custos e IRRF (para exibição contábil)
 * - `liquidoFiscal`: Resultado após custos, SEM deduzir IRRF (para cálculo DARF)
 *
 * Nota: IRRF é recolhimento antecipado de imposto, não é custo operacional.
 * A DARF deve ser calculada sobre o lucro operacional (sem deduzir IRRF),
 * e então o IRRF é subtraído do imposto devido.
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
  if (!preco_saida) return { pontos: 0, bruto: 0, liquido: 0, liquidoFiscal: 0, isFechado: false }

  const pEntrada = toSafeNumber(preco_entrada)
  const pSaida = toSafeNumber(preco_saida)
  const qtd = toSafeNumber(qtd_contratos)
  const tickVal = toSafeNumber(valor_tick)
  const custoOp = toSafeNumber(custo_operacional)
  const irrf = toSafeNumber(irrf_descontado)

  const multiplier = tipo_operacao === 'Compra' ? 1 : -1

  // Cálculo seguro
  const pontos = roundFloat((pSaida - pEntrada) * multiplier)
  const bruto = roundFloat(pontos * tickVal * qtd)

  // Líquido contábil: inclui IRRF como dedução (para exibição no Diário)
  const liquido = roundFloat(bruto - custoOp - irrf)

  // Líquido fiscal: apenas custos operacionais (para cálculo DARF)
  // IRRF é deduzido diretamente do imposto devido, não da base de cálculo
  const liquidoFiscal = roundFloat(bruto - custoOp)

  return {
    pontos,
    bruto,
    liquido,
    liquidoFiscal,
    isFechado: true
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
