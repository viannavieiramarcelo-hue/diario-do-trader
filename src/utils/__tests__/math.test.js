/**
 * Testes Unitários para módulo math.js
 *
 * Testa todas as funções de cálculos financeiros e conversões
 * do diário do trader.
 *
 * @jest-environment node
 */

import {
  toSafeNumber,
  roundFloat,
  calculateTradeResult,
  formatCurrency,
  formatCurrencyCompact,
  calculateEquityCurve,
  calculateEquityCurveInR,
  calculateRiskValue,
  sumRiskBrlForDay,
  sumRealizedPnlForDay,
  calculateSharpeLikeR,
  buildBehavioralInsights,
  buildTimingInsights
} from '../math'

describe('math.js - Utilitários Financeiros', () => {
  // ==========================================================================
  // toSafeNumber - Conversão segura de valores
  // ==========================================================================

  describe('toSafeNumber()', () => {
    it('deve retornar 0 para valores nulos ou vazios', () => {
      expect(toSafeNumber(null)).toBe(0)
      expect(toSafeNumber(undefined)).toBe(0)
      expect(toSafeNumber('')).toBe(0)
    })

    it('deve retornar o próprio número se já for number', () => {
      expect(toSafeNumber(10)).toBe(10)
      expect(toSafeNumber(0)).toBe(0)
      expect(toSafeNumber(-5.5)).toBe(-5.5)
      expect(toSafeNumber(999.99)).toBe(999.99)
    })

    it('deve converter string com ponto decimal corretamente', () => {
      expect(toSafeNumber('123.45')).toBe(123.45)
      expect(toSafeNumber('0.5')).toBe(0.5)
      expect(toSafeNumber('-10.25')).toBe(-10.25)
    })

    it('deve converter string com vírgula decimal para ponto', () => {
      expect(toSafeNumber('123,45')).toBe(123.45)
      expect(toSafeNumber('0,5')).toBe(0.5)
      expect(toSafeNumber('-10,25')).toBe(-10.25)
    })

    it('deve retornar 0 para strings não numéricas', () => {
      expect(toSafeNumber('abc')).toBe(0)
      expect(toSafeNumber('texto')).toBe(0)
      expect(toSafeNumber('NaN')).toBe(0)
    })

    it('deve converter números muito grandes', () => {
      expect(toSafeNumber('999999.99')).toBe(999999.99)
      expect(toSafeNumber(1000000)).toBe(1000000)
    })

    it('deve lidar com zeros e negativos', () => {
      expect(toSafeNumber('0')).toBe(0)
      expect(toSafeNumber('-0')).toBe(0) // Normaliza -0 para 0
      expect(toSafeNumber(0)).toBe(0)
    })
  })

  // ==========================================================================
  // roundFloat - Arredondamento de ponto flutuante
  // ==========================================================================

  describe('roundFloat()', () => {
    it('deve arredondar para 2 casas decimais por padrão', () => {
      expect(roundFloat(10.123456)).toBe(10.12)
      expect(roundFloat(10.126789)).toBe(10.13)
      expect(roundFloat(0.555)).toBe(0.56)
    })

    it('deve arredondar para precisão customizada', () => {
      expect(roundFloat(10.12345, 0)).toBe(10)
      expect(roundFloat(10.12345, 1)).toBe(10.1)
      expect(roundFloat(10.12345, 3)).toBe(10.123)
      expect(roundFloat(10.12345, 4)).toBe(10.1235)
    })

    it('deve corrigir imprecisões de IEEE 754', () => {
      const result = 0.1 + 0.2 // Retorna 0.30000000000000004 sem correção
      expect(roundFloat(result)).toBe(0.3)

      const result2 = 1.005 * 100 // Problemas conhecidos de precisão
      expect(roundFloat(result2)).toBe(100.5)
    })

    it('deve lidar com números negativos', () => {
      expect(roundFloat(-10.126)).toBe(-10.13)
      expect(roundFloat(-0.555)).toBe(-0.56)
      expect(roundFloat(-99.999, 1)).toBe(-100.0)
    })

    it('deve lidar com zeros', () => {
      expect(roundFloat(0)).toBe(0)
      expect(roundFloat(0.001)).toBe(0)
      expect(roundFloat(0.005)).toBe(0.01)
    })

    it('deve arredondar números inteiros corretamente', () => {
      expect(roundFloat(10)).toBe(10)
      expect(roundFloat(100, 0)).toBe(100)
      expect(roundFloat(999, 3)).toBe(999)
    })
  })

  // ==========================================================================
  // calculateTradeResult - Cálculo de resultado de trade
  // ==========================================================================

  describe('calculateTradeResult()', () => {
    // Trade fechado com lucro (compra)
    it('deve calcular lucro em operação de compra', () => {
      const trade = {
        preco_entrada: 100,
        preco_saida: 110,
        qtd_contratos: 1,
        valor_tick: 0.25,
        tipo_operacao: 'Compra',
        custo_operacional: 2,
        irrf_descontado: 0.5
      }

      const result = calculateTradeResult(trade)

      expect(result.isFechado).toBe(true)
      expect(result.pontos).toBe(10) // 110 - 100
      expect(result.bruto).toBe(2.5) // 10 * 0.25 * 1
      expect(result.liquido).toBe(0) // 2.5 - 2 - 0.5
    })

    // Trade fechado com prejuízo (compra)
    it('deve calcular prejuízo em operação de compra', () => {
      const trade = {
        preco_entrada: 110,
        preco_saida: 100,
        qtd_contratos: 1,
        valor_tick: 0.25,
        tipo_operacao: 'Compra',
        custo_operacional: 2,
        irrf_descontado: 0
      }

      const result = calculateTradeResult(trade)

      expect(result.isFechado).toBe(true)
      expect(result.pontos).toBe(-10) // 100 - 110
      expect(result.bruto).toBe(-2.5) // -10 * 0.25 * 1
      expect(result.liquido).toBe(-4.5) // -2.5 - 2
    })

    // Trade fechado com lucro (venda)
    it('deve calcular lucro em operação de venda', () => {
      const trade = {
        preco_entrada: 110,
        preco_saida: 100,
        qtd_contratos: 1,
        valor_tick: 0.25,
        tipo_operacao: 'Venda',
        custo_operacional: 1,
        irrf_descontado: 0
      }

      const result = calculateTradeResult(trade)

      expect(result.isFechado).toBe(true)
      expect(result.pontos).toBe(10) // (100 - 110) * -1
      expect(result.bruto).toBe(2.5) // 10 * 0.25 * 1
      expect(result.liquido).toBe(1.5) // 2.5 - 1
    })

    // Trade fechado com prejuízo (venda)
    it('deve calcular prejuízo em operação de venda', () => {
      const trade = {
        preco_entrada: 100,
        preco_saida: 110,
        qtd_contratos: 1,
        valor_tick: 0.25,
        tipo_operacao: 'Venda',
        custo_operacional: 1,
        irrf_descontado: 0
      }

      const result = calculateTradeResult(trade)

      expect(result.isFechado).toBe(true)
      expect(result.pontos).toBe(-10) // (110 - 100) * -1
      expect(result.bruto).toBe(-2.5)
      expect(result.liquido).toBe(-3.5)
    })

    // Trade com múltiplos contratos
    it('deve calcular resultado com múltiplos contratos', () => {
      const trade = {
        preco_entrada: 100,
        preco_saida: 105,
        qtd_contratos: 5,
        valor_tick: 0.5,
        tipo_operacao: 'Compra',
        custo_operacional: 10,
        irrf_descontado: 2
      }

      const result = calculateTradeResult(trade)

      expect(result.pontos).toBe(5)
      expect(result.bruto).toBe(12.5) // 5 * 0.5 * 5
      expect(result.liquido).toBe(0.5) // 12.5 - 10 - 2
    })

    // Trade aberto (sem preço de saída)
    it('deve retornar resultado vazio para trade aberto', () => {
      const trade = {
        preco_entrada: 100,
        preco_saida: null,
        qtd_contratos: 1,
        valor_tick: 0.25,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      }

      const result = calculateTradeResult(trade)

      expect(result.isFechado).toBe(false)
      expect(result.pontos).toBe(0)
      expect(result.bruto).toBe(0)
      expect(result.liquido).toBe(0)
    })

    it('deve retornar resultado vazio para trade sem saída (undefined)', () => {
      const trade = {
        preco_entrada: 100,
        preco_saida: undefined,
        qtd_contratos: 1,
        valor_tick: 0.25,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      }

      const result = calculateTradeResult(trade)

      expect(result.isFechado).toBe(false)
    })

    // Trade sem custos
    it('deve calcular corretamente sem custos operacionais', () => {
      const trade = {
        preco_entrada: 100,
        preco_saida: 110,
        qtd_contratos: 1,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      }

      const result = calculateTradeResult(trade)

      expect(result.liquido).toBe(result.bruto)
    })

    // Trade com valores string (conversão)
    it('deve converter strings para números automaticamente', () => {
      const trade = {
        preco_entrada: '100',
        preco_saida: '110',
        qtd_contratos: '2',
        valor_tick: '0.25',
        tipo_operacao: 'Compra',
        custo_operacional: '1',
        irrf_descontado: '0.5'
      }

      const result = calculateTradeResult(trade)

      expect(result.isFechado).toBe(true)
      expect(result.pontos).toBe(10)
      expect(result.bruto).toBe(5) // 10 * 0.25 * 2
      expect(result.liquido).toBe(3.5) // 5 - 1 - 0.5
    })

    // Trade real de WDO (índice futuro)
    it('deve calcular trade real de WDO corretamente', () => {
      const trade = {
        preco_entrada: 131500,
        preco_saida: 131550,
        qtd_contratos: 2,
        valor_tick: 0.25,
        tipo_operacao: 'Compra',
        custo_operacional: 2.5,
        irrf_descontado: 0.1
      }

      const result = calculateTradeResult(trade)

      expect(result.pontos).toBe(50)
      expect(result.bruto).toBe(25) // 50 * 0.25 * 2
      expect(result.liquido).toBe(22.4) // 25 - 2.5 - 0.1
    })
  })

  describe('calculateRiskValue()', () => {
    it('deve usar |entrada−stop| × tick × quantidade', () => {
      const trade = {
        preco_entrada: 100000,
        preco_stop: 99800,
        valor_tick: 0.2,
        qtd_contratos: 1,
        tipo_operacao: 'Compra'
      }
      expect(calculateRiskValue(trade)).toBe(40)
    })

    it('deve retornar 0 sem stop', () => {
      expect(calculateRiskValue({ preco_entrada: 100, valor_tick: 1, qtd_contratos: 1 })).toBe(0)
    })
  })

  describe('sumRiskBrlForDay()', () => {
    it('deve somar 1R do dia e excluir id em edição', () => {
      const trades = [
        {
          id: 1,
          datetime_entrada: '2026-05-10 10:00:00',
          preco_entrada: 100,
          preco_stop: 90,
          valor_tick: 1,
          qtd_contratos: 1
        },
        {
          id: 2,
          datetime_entrada: '2026-05-10 14:00:00',
          preco_entrada: 100,
          preco_stop: 80,
          valor_tick: 1,
          qtd_contratos: 1
        },
        {
          id: 3,
          datetime_entrada: '2026-05-11 10:00:00',
          preco_entrada: 100,
          preco_stop: 90,
          valor_tick: 1,
          qtd_contratos: 1
        }
      ]
      expect(sumRiskBrlForDay(trades, '2026-05-10', 1)).toBe(20)
    })
  })

  describe('sumRealizedPnlForDay()', () => {
    it('deve somar P&L líquido de trades fechados do dia e ignorar abertos', () => {
      const trades = [
        {
          datetime_entrada: '2026-05-10 10:00:00',
          preco_entrada: 100,
          preco_saida: 110,
          valor_tick: 1,
          qtd_contratos: 1,
          tipo_operacao: 'Compra'
        },
        {
          datetime_entrada: '2026-05-10 14:00:00',
          preco_entrada: 100,
          preco_saida: 90,
          valor_tick: 1,
          qtd_contratos: 1,
          tipo_operacao: 'Compra'
        },
        {
          datetime_entrada: '2026-05-10 16:00:00',
          preco_entrada: 100,
          tipo_operacao: 'Compra'
        },
        {
          datetime_entrada: '2026-05-11 10:00:00',
          preco_entrada: 100,
          preco_saida: 105,
          valor_tick: 1,
          qtd_contratos: 1,
          tipo_operacao: 'Compra'
        }
      ]
      expect(sumRealizedPnlForDay(trades, '2026-05-10')).toBe(0)
    })
  })

  // ==========================================================================
  // formatCurrency - Formatação de moeda
  // ==========================================================================

  describe('formatCurrency()', () => {
    it('deve formatar números positivos em BRL', () => {
      expect(formatCurrency(100)).toBe('R$ 100,00')
      expect(formatCurrency(1000.5)).toBe('R$ 1.000,50')
      expect(formatCurrency(999999.99)).toBe('R$ 999.999,99')
    })

    it('deve formatar números negativos em BRL', () => {
      expect(formatCurrency(-100)).toBe('-R$ 100,00')
      expect(formatCurrency(-1000.5)).toBe('-R$ 1.000,50')
    })

    it('deve formatar zero corretamente', () => {
      expect(formatCurrency(0)).toBe('R$ 0,00')
    })

    it('deve retornar "-" para valores nulos ou indefinidos', () => {
      expect(formatCurrency(null)).toBe('-')
      expect(formatCurrency(undefined)).toBe('-')
      expect(formatCurrency('')).toBe('-')
    })

    it('deve converter strings numéricas antes de formatar', () => {
      expect(formatCurrency('100')).toBe('R$ 100,00')
      expect(formatCurrency('1000.50')).toBe('R$ 1.000,50')
    })

    it('deve arredondar para 2 casas decimais', () => {
      expect(formatCurrency(10.123)).toBe('R$ 10,12')
      expect(formatCurrency(10.567)).toBe('R$ 10,57')
    })

    it('deve formatar valores muito pequenos', () => {
      expect(formatCurrency(0.01)).toBe('R$ 0,01')
      expect(formatCurrency(0.99)).toBe('R$ 0,99')
    })

    it('deve formatar valores muito grandes', () => {
      expect(formatCurrency(1000000)).toBe('R$ 1.000.000,00')
      expect(formatCurrency(999999999.99)).toBe('R$ 999.999.999,99')
    })
  })

  describe('formatCurrencyCompact()', () => {
    it('deve usar formato integral abaixo de 100 mil', () => {
      expect(formatCurrencyCompact(99_999.99)).toBe('R$ 99.999,99')
      expect(formatCurrencyCompact(-50_000)).toBe('-R$ 50.000,00')
    })

    it('deve abreviar em mil a partir de 100 mil', () => {
      expect(formatCurrencyCompact(100_000)).toBe('R$ 100 mil')
      expect(formatCurrencyCompact(125_432.1)).toBe('R$ 125,4 mil')
      expect(formatCurrencyCompact(-125_432.1)).toBe('-R$ 125,4 mil')
    })

    it('deve abreviar em mi a partir de 1 milhão', () => {
      expect(formatCurrencyCompact(1_000_000)).toBe('R$ 1 mi')
      expect(formatCurrencyCompact(2_345_678)).toBe('R$ 2,3 mi')
      expect(formatCurrencyCompact(-9_500_000)).toBe('-R$ 9,5 mi')
    })

    it('deve retornar "-" para valores inválidos', () => {
      expect(formatCurrencyCompact(null)).toBe('-')
      expect(formatCurrencyCompact(undefined)).toBe('-')
    })
  })

  // ==========================================================================
  // calculateEquityCurve - Bruto + Líquido
  // ==========================================================================

  describe('calculateEquityCurve()', () => {
    it('deve retornar estruturas vazias sem trades fechados', () => {
      expect(calculateEquityCurve([])).toEqual({
        labels: [],
        data: [],
        grossData: [],
        drawdownData: []
      })
    })

    it('acumula bruto e líquido a partir do capital inicial', () => {
      const trade = {
        qtd_contratos: 1,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        preco_entrada: 100,
        preco_saida: 110,
        preco_stop: 90,
        custo_operacional: 2,
        irrf_descontado: 0,
        datetime_entrada: '2025-01-01 10:00:00',
        datetime_saida: '2025-01-01 11:00:00'
      }
      const curve = calculateEquityCurve([trade], 1000)
      expect(curve.data).toEqual([1000, 1008])
      expect(curve.grossData).toEqual([1000, 1010])
      expect(curve.drawdownData).toEqual([0, 0])
    })
  })

  // ==========================================================================
  // calculateEquityCurveInR - Curva acumulada e drawdown em R
  // ==========================================================================

  describe('calculateEquityCurveInR()', () => {
    it('deve retornar estruturas vazias sem trades fechados', () => {
      expect(calculateEquityCurveInR([])).toEqual({
        labels: [],
        data: [],
        drawdownData: []
      })
    })

    it('deve alinhar drawdownData ao pico acumulado em R', () => {
      const base = {
        qtd_contratos: 1,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        preco_stop: 90,
        custo_operacional: 0,
        irrf_descontado: 0
      }
      const t1 = {
        ...base,
        preco_entrada: 100,
        preco_saida: 110,
        datetime_entrada: '2025-01-01 10:00:00',
        datetime_saida: '2025-01-01 11:00:00'
      }
      const t2 = {
        ...base,
        preco_entrada: 100,
        preco_saida: 95,
        datetime_entrada: '2025-01-02 10:00:00',
        datetime_saida: '2025-01-02 11:00:00'
      }
      const curve = calculateEquityCurveInR([t2, t1])
      expect(curve.data).toEqual([0, 1, 0.5])
      expect(curve.drawdownData).toEqual([0, 0, -0.5])
      expect(curve.labels).toHaveLength(3)
    })
  })

  // ==========================================================================
  // Testes de Integração
  // ==========================================================================

  describe('calculateSharpeLikeR()', () => {
    const base = {
      preco_entrada: 100,
      preco_stop: 99,
      qtd_contratos: 1,
      valor_tick: 1,
      tipo_operacao: 'Compra',
      custo_operacional: 0,
      irrf_descontado: 0
    }

    it('retorna inválido sem amostra suficiente', () => {
      expect(calculateSharpeLikeR([]).invalidReason).toBe('insufficient_sample')
      expect(calculateSharpeLikeR([{ ...base, preco_saida: 101 }]).invalidReason).toBe(
        'insufficient_sample'
      )
    })

    it('retorna inválido quando todos os R são iguais', () => {
      const trades = [
        { ...base, preco_saida: 101 },
        { ...base, preco_saida: 101 },
        { ...base, preco_saida: 101 }
      ]
      const r = calculateSharpeLikeR(trades)
      expect(r.isValid).toBe(false)
      expect(r.invalidReason).toBe('zero_variance')
    })

    it('calcula coeficiente para dois R distintos válidos', () => {
      const trades = [
        { ...base, preco_saida: 101 },
        { ...base, preco_saida: 102 }
      ]
      const r = calculateSharpeLikeR(trades)
      expect(r.isValid).toBe(true)
      expect(r.n).toBe(2)
      expect(r.value).toBe(2.12)
    })
  })

  describe('buildBehavioralInsights() / buildTimingInsights()', () => {
    it('destaca segmento com expectativa bem abaixo da média global', () => {
      const stats = {
        expectancyR: { value: 0.4 },
        dataCoverage: {
          closed: 10,
          withMarketContext: 10,
          withEmotion: 0,
          pctMarketContext: 1,
          pctEmotion: 0,
          minCoverage: 0.7,
          maxMissing: 4
        },
        statsByContextoMercado: [
          { name: 'Em tendência', totalTrades: 10, expectancy: -0.2, winRate: 40, result: -100 }
        ],
        statsByEstadoEmocional: []
      }
      const lines = buildBehavioralInsights(stats)
      expect(lines.length).toBeGreaterThanOrEqual(1)
      expect(lines[0].text).toContain('Em tendência')
    })

    it('não gera insights comportamentais sem cobertura mínima do eixo', () => {
      const stats = {
        expectancyR: { value: 0.4 },
        dataCoverage: {
          closed: 10,
          withMarketContext: 2,
          withEmotion: 2,
          pctMarketContext: 0.2,
          pctEmotion: 0.2,
          minCoverage: 0.7,
          maxMissing: 4
        },
        statsByContextoMercado: [
          { name: 'Em tendência', totalTrades: 10, expectancy: -0.2, winRate: 40, result: -100 }
        ],
        statsByEstadoEmocional: []
      }
      expect(buildBehavioralInsights(stats)).toHaveLength(0)
    })

    it('destaca horário fraco vs benchmark', () => {
      const stats = {
        expectancyR: { value: 0.5 },
        statsByHour: [
          { name: '10h–11h', totalTrades: 8, expectancy: -0.1, winRate: 40, result: 0 }
        ],
        statsByDayOfWeek: []
      }
      const lines = buildTimingInsights(stats)
      expect(lines.some((l) => l.text.includes('10h–11h'))).toBe(true)
    })
  })

  describe('Integração - Fluxo completo', () => {
    it('deve processar um trade completo do início ao fim', () => {
      // Simula entrada do usuário (strings)
      const userInput = {
        preco_entrada: '131.500,00', // String com vírgula
        preco_saida: '131.550,00',
        qtd_contratos: '2',
        valor_tick: '0,25', // String com vírgula
        tipo_operacao: 'Compra',
        custo_operacional: '2,50',
        irrf_descontado: '0,10'
      }

      // Converte valores
      const trade = {
        preco_entrada: toSafeNumber(userInput.preco_entrada),
        preco_saida: toSafeNumber(userInput.preco_saida),
        qtd_contratos: toSafeNumber(userInput.qtd_contratos),
        valor_tick: toSafeNumber(userInput.valor_tick),
        tipo_operacao: userInput.tipo_operacao,
        custo_operacional: toSafeNumber(userInput.custo_operacional),
        irrf_descontado: toSafeNumber(userInput.irrf_descontado)
      }

      // Calcula resultado
      const result = calculateTradeResult(trade)

      // Formata para exibição
      const liquidoFormatado = formatCurrency(result.liquido)

      // Verifica resultado final
      expect(result.isFechado).toBe(true)
      expect(liquidoFormatado).toMatch(/R\$/)
    })
  })
})
