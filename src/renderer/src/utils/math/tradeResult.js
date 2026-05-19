/**
 * Trade result calculation utilities
 * Functions for calculating trade results, R-multiples, and efficiency
 */

import { toSafeNumber, roundFloat } from './core'
import { toLocalDateKey } from '../date'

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
 * Calcula o valor financeiro de 1R (risco até o stop), alinhado ao P&amp;L:
 * |pontos até o stop| × valor do tick × quantidade.
 *
 * @param {Object} trade - Objeto do trade (preco_entrada, preco_stop, valor_tick, qtd_contratos)
 * @returns {number} Risco em R$ (0 se inválido)
 */
export const calculateRiskValue = (trade) => {
  if (!trade.preco_stop) return 0
  const pEntrada = toSafeNumber(trade.preco_entrada)
  const pStop = toSafeNumber(trade.preco_stop)
  const qtd = toSafeNumber(trade.qtd_contratos)
  const tickVal = toSafeNumber(trade.valor_tick)
  const adversePoints = Math.abs(pEntrada - pStop)
  return roundFloat(adversePoints * tickVal * qtd)
}

/**
 * Soma o risco (1R em R$) de todos os trades cuja data de entrada coincide com o dia indicado.
 * @param {Array<Object>} trades
 * @param {string|null} yyyyMmDd - ex. 2026-05-13
 * @param {number|string|null} excludeTradeId - id a ignorar (edição)
 */
export const sumRiskBrlForDay = (trades, yyyyMmDd, excludeTradeId) => {
  if (!yyyyMmDd || !Array.isArray(trades)) return 0
  const ex = excludeTradeId != null && excludeTradeId !== '' ? Number(excludeTradeId) : null
  const sum = trades.reduce((acc, t) => {
    if (ex != null && !Number.isNaN(ex) && Number(t.id) === ex) return acc
    const key = toLocalDateKey(t.datetime_entrada)
    if (key !== yyyyMmDd) return acc
    const v = calculateRiskValue(t)
    return acc + (v > 0 ? v : 0)
  }, 0)
  return roundFloat(sum, 2)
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
 * Calcula o valor financeiro do MFE e MAE.
 * Os campos trade.mfe e trade.mae armazenam preços do ativo (mesma escala da entrada), não pontos.
 * @param {Object} trade
 * @returns {{ mfeFinancial: number, maeFinancial: number }}
 */
export const calculateFinancialExcursions = (trade) => {
  const mfePrice = toSafeNumber(trade.mfe)
  const maePrice = toSafeNumber(trade.mae)
  const entryPrice = toSafeNumber(trade.preco_entrada)
  const qtd = toSafeNumber(trade.qtd_contratos)
  const tickVal = toSafeNumber(trade.valor_tick)

  const multiplier = trade.tipo_operacao === 'Compra' ? 1 : -1

  let mfeFinancial = 0
  let maeFinancial = 0

  if (mfePrice > 0 && entryPrice > 0) {
    const mfePoints = (mfePrice - entryPrice) * multiplier
    // Apenas considera excursões positivas (a favor)
    mfeFinancial = Math.max(0, roundFloat(mfePoints * tickVal * qtd))
  }

  if (maePrice > 0 && entryPrice > 0) {
    const maePoints = (maePrice - entryPrice) * multiplier
    // MAE é a excursão contra, então esperamos pontos negativos,
    // mas convertemos para absoluto financeiro.
    if (maePoints < 0) {
      maeFinancial = Math.abs(roundFloat(maePoints * tickVal * qtd))
    }
  }

  return { mfeFinancial, maeFinancial }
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
  const result = calculateTradeResult(trade)
  if (!result.isFechado) return { value: null, isValid: false }

  // 1. Tenta usar MFE primeiro (Eficiência MFE)
  // MFE Efficiency = (Lucro Bruto / MFE Financeiro) * 100
  const mfePrice = toSafeNumber(trade.mfe)
  if (mfePrice > 0) {
    const { mfeFinancial } = calculateFinancialExcursions(trade)

    if (mfeFinancial > 0) {
      if (result.bruto <= 0) return { value: 0, isValid: true } // Loss

      // Se saiu com lucro maior que MFE, caps em 100%
      const iec = Math.min((result.bruto / mfeFinancial) * 100, 100)
      return {
        value: roundFloat(iec, 1),
        isValid: true
      }
    }
  }

  // 2. Fallback para Eficiência por R-Múltiplo (Realizado / Planejado)
  const rRealizado = calculateRMultiple(trade)
  if (!rRealizado.isValid) {
    return { value: null, isValid: false }
  }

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

  // Calcular IEC R-Múltiplo
  const iec = (rRealizado.value / rPlanejado) * 100

  return {
    value: roundFloat(iec, 1),
    isValid: true
  }
}
