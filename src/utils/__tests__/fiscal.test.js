/**
 * Unit tests for fiscal.js module
 *
 * Tests all DARF calculation functions with real-world scenarios
 * including the 3 scenarios provided by the user.
 *
 * @jest-environment node
 */

import {
  isDayTrade,
  calculateMonthlyResult,
  calculateDarfForMonth,
  calculateLastBusinessDay,
  calculateDarfDueDate,
  processFiscalHistory,
  calculateFiscalSummary,
  calculateDayTradeIrrf
} from '../math/fiscal'

// ==========================================================================
// calculateDayTradeIrrf - IRRF inference for Day Trade
// ==========================================================================

describe('calculateDayTradeIrrf()', () => {
  it('returns 1% of gross when no operational cost', () => {
    expect(calculateDayTradeIrrf(200, 0)).toBe(2)
  })

  it('subtracts operational cost from the base before applying 1%', () => {
    // bruto 200 - custo 5 = liquidoFiscal 195 → 1% = 1.95
    expect(calculateDayTradeIrrf(200, 5)).toBe(1.95)
  })

  it('returns 0 for loss (no IRRF on negative result)', () => {
    expect(calculateDayTradeIrrf(-150, 0)).toBe(0)
    expect(calculateDayTradeIrrf(-150, 5)).toBe(0)
  })

  it('returns 0 when cost equals or exceeds gross profit', () => {
    expect(calculateDayTradeIrrf(50, 50)).toBe(0)
    expect(calculateDayTradeIrrf(50, 75)).toBe(0)
  })

  it('handles string inputs gracefully', () => {
    expect(calculateDayTradeIrrf('200', '5')).toBe(1.95)
  })

  it('handles null / undefined as zero', () => {
    expect(calculateDayTradeIrrf(null, null)).toBe(0)
    expect(calculateDayTradeIrrf(undefined, undefined)).toBe(0)
  })

  it('defaults operational cost to zero when omitted', () => {
    expect(calculateDayTradeIrrf(1000)).toBe(10)
  })
})

// ==========================================================================
// isDayTrade - Trade classification
// ==========================================================================

describe('isDayTrade()', () => {
  it('should return true for same-day entry and exit', () => {
    const trade = {
      datetime_entrada: '2024-01-15 09:30:00',
      datetime_saida: '2024-01-15 16:45:00'
    }
    expect(isDayTrade(trade)).toBe(true)
  })

  it('should return false for different-day entry and exit', () => {
    const trade = {
      datetime_entrada: '2024-01-15 09:30:00',
      datetime_saida: '2024-01-16 10:00:00'
    }
    expect(isDayTrade(trade)).toBe(false)
  })

  it('should return false for trade without exit date', () => {
    const trade = {
      datetime_entrada: '2024-01-15 09:30:00',
      datetime_saida: null
    }
    expect(isDayTrade(trade)).toBe(false)
  })

  it('should return false for trade without entry date', () => {
    const trade = {
      datetime_entrada: null,
      datetime_saida: '2024-01-15 16:45:00'
    }
    expect(isDayTrade(trade)).toBe(false)
  })
})

// ==========================================================================
// calculateDarfForMonth - Core DARF calculation
// ==========================================================================

describe('calculateDarfForMonth()', () => {
  // Scenario 1: Profit with DARF to pay
  it('should calculate DARF for month with profit (Scenario 1)', () => {
    const result = calculateDarfForMonth(5000, 50, 0)

    expect(result.baseTributavel).toBe(5000)
    expect(result.impostoDevido).toBe(1000) // 20% of 5000
    expect(result.darfAPagar).toBe(950) // 1000 - 50
    expect(result.prejuizoUtilizado).toBe(0)
    expect(result.prejuizoRestante).toBe(0)
  })

  // Scenario 2: Loss (accumulate for future)
  it('should accumulate loss for month with negative result (Scenario 2)', () => {
    const result = calculateDarfForMonth(-3200, 0, 0)

    expect(result.baseTributavel).toBe(0)
    expect(result.impostoDevido).toBe(0)
    expect(result.darfAPagar).toBe(0)
    expect(result.prejuizoUtilizado).toBe(0)
    expect(result.prejuizoRestante).toBe(3200)
  })

  // Scenario 3: Profit with loss compensation
  it('should compensate previous loss from profit (Scenario 3)', () => {
    const result = calculateDarfForMonth(4000, 40, 3200)

    expect(result.baseTributavel).toBe(800) // 4000 - 3200
    expect(result.impostoDevido).toBe(160) // 20% of 800
    expect(result.darfAPagar).toBe(120) // 160 - 40
    expect(result.prejuizoUtilizado).toBe(3200)
    expect(result.prejuizoRestante).toBe(0)
  })

  it('should carry over partial loss when profit is less than accumulated loss', () => {
    const result = calculateDarfForMonth(2000, 20, 3200)

    expect(result.baseTributavel).toBe(0) // 2000 - 2000 (partial compensation)
    expect(result.impostoDevido).toBe(0)
    expect(result.darfAPagar).toBe(0)
    expect(result.prejuizoUtilizado).toBe(2000)
    expect(result.prejuizoRestante).toBe(1200) // 3200 - 2000
  })

  it('should use custom tax rate when provided', () => {
    const result = calculateDarfForMonth(5000, 0, 0, 0.15) // 15% rate

    expect(result.impostoDevido).toBe(750) // 15% of 5000
    expect(result.darfAPagar).toBe(750)
  })

  it('should not return negative DARF when IRRF exceeds tax', () => {
    const result = calculateDarfForMonth(100, 50, 0)

    expect(result.impostoDevido).toBe(20) // 20% of 100
    expect(result.darfAPagar).toBe(0) // Cannot be negative
  })
})

// ==========================================================================
// calculateLastBusinessDay - Due date calculation
// ==========================================================================

describe('calculateLastBusinessDay()', () => {
  it('should return last weekday when month ends on Friday', () => {
    // January 2024 ends on Wednesday 31st
    const result = calculateLastBusinessDay(2024, 1)
    expect(result.getDate()).toBe(31)
    expect(result.getDay()).toBe(3) // Wednesday
  })

  it('should return Friday when month ends on Saturday', () => {
    // March 2024 ends on Sunday 31st
    const result = calculateLastBusinessDay(2024, 3)
    expect(result.getDate()).toBe(29) // Friday
    expect(result.getDay()).toBe(5) // Friday
  })

  it('should return Friday when month ends on Sunday', () => {
    // June 2024 ends on Sunday 30th
    const result = calculateLastBusinessDay(2024, 6)
    expect(result.getDate()).toBe(28) // Friday
    expect(result.getDay()).toBe(5) // Friday
  })
})

describe('calculateDarfDueDate()', () => {
  it('should return last business day of following month', () => {
    // Trade in January 2024 -> Due February 2024
    const result = calculateDarfDueDate(2024, 1)
    expect(result.getMonth()).toBe(1) // February (0-indexed)
    expect(result.getFullYear()).toBe(2024)
  })

  it('should handle December correctly (next year)', () => {
    // Trade in December 2024 -> Due January 2025
    const result = calculateDarfDueDate(2024, 12)
    expect(result.getMonth()).toBe(0) // January
    expect(result.getFullYear()).toBe(2025)
  })
})

// ==========================================================================
// calculateMonthlyResult - Monthly aggregation
// ==========================================================================

describe('calculateMonthlyResult()', () => {
  it('should sum net results and IRRF from trades', () => {
    const trades = [
      {
        preco_entrada: 100,
        preco_saida: 110,
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 5,
        irrf_descontado: 10
      },
      {
        preco_entrada: 200,
        preco_saida: 190,
        qtd_contratos: 5,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 5,
        irrf_descontado: 0
      }
    ]

    const result = calculateMonthlyResult(trades)

    // Trade 1: liquidoFiscal = (110-100)*10*1 - 5 = 100 - 5 = 95 (sem IRRF)
    // Trade 2: liquidoFiscal = (190-200)*5*1 - 5 = -50 - 5 = -55
    // Total: 95 - 55 = 40
    expect(result.lucroLiquido).toBe(40)
    expect(result.irrfRetido).toBe(10)
    expect(result.tradesCount).toBe(2)
  })

  it('should return zeros for empty trade list', () => {
    const result = calculateMonthlyResult([])

    expect(result.lucroLiquido).toBe(0)
    expect(result.irrfRetido).toBe(0)
    expect(result.tradesCount).toBe(0)
  })
})

// ==========================================================================
// processFiscalHistory - Complete flow
// ==========================================================================

describe('processFiscalHistory()', () => {
  it('should process the 3 user scenarios correctly', () => {
    // Create trades that simulate the 3 scenarios
    // NOTE: calculateTradeResult already subtracts irrf_descontado from liquido
    // So lucroLiquido = bruto - custo_operacional - irrf_descontado
    const trades = [
      // Month 1 (January): Want R$ 5000 lucro liquido, R$ 50 IRRF
      // bruto = 5050, liquido = 5050 - 0 - 50 = 5000
      // pontos = 505, qtd = 10, tick = 1 -> bruto = 505 * 1 * 10 = 5050
      {
        datetime_entrada: '2024-01-15 09:00:00',
        datetime_saida: '2024-01-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 605, // (605 - 100) = 505 pontos, 505 * 10 * 1 = 5050 bruto
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 50
      },
      // Month 2 (February): Want R$ 3200 loss
      // liquido = (68 - 100) * 100 * 1 - 0 - 0 = -3200
      {
        datetime_entrada: '2024-02-15 09:00:00',
        datetime_saida: '2024-02-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 68,
        qtd_contratos: 100,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      },
      // Month 3 (March): Want R$ 4000 lucro liquido, R$ 40 IRRF
      // bruto = 4040, liquido = 4040 - 0 - 40 = 4000
      // pontos = 404, qtd = 10, tick = 1 -> bruto = 404 * 10 * 1 = 4040
      {
        datetime_entrada: '2024-03-15 09:00:00',
        datetime_saida: '2024-03-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 504, // (504 - 100) = 404 pontos, 404 * 10 * 1 = 4040 bruto
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 40
      }
    ]

    const history = processFiscalHistory(trades)

    expect(history).toHaveLength(3)

    // Month 1: lucroLiquido = bruto - custo = 5050 - 0 = 5050, R$ 50 IRRF
    // baseTributavel = 5050, imposto = 1010, DARF = 1010 - 50 = 960
    expect(history[0].monthKey).toBe('2024-01')
    expect(history[0].lucroLiquido).toBe(5050)
    expect(history[0].irrfRetido).toBe(50)
    expect(history[0].darfAPagar).toBe(960)
    expect(history[0].prejuizoAcumulado).toBe(0)

    // Month 2: R$ 3200 loss, no DARF, accumulate R$ 3200
    expect(history[1].monthKey).toBe('2024-02')
    expect(history[1].lucroLiquido).toBe(-3200)
    expect(history[1].darfAPagar).toBe(0)
    expect(history[1].prejuizoAcumulado).toBe(3200)

    // Month 3: lucroLiquido = 4040 - 0 = 4040, compensar 3200, base = 840
    // imposto = 168, DARF = 168 - 40 = 128
    expect(history[2].monthKey).toBe('2024-03')
    expect(history[2].lucroLiquido).toBe(4040)
    expect(history[2].irrfRetido).toBe(40)
    expect(history[2].prejuizoAnterior).toBe(3200)
    expect(history[2].baseTributavel).toBe(840)
    expect(history[2].darfAPagar).toBe(128)
    expect(history[2].prejuizoAcumulado).toBe(0)
  })

  it('should filter out Swing Trades', () => {
    const trades = [
      // Day Trade: bruto = (200-100)*10*1 = 1000, liquido = 1000 - 0 - 10 = 990
      {
        datetime_entrada: '2024-01-15 09:00:00',
        datetime_saida: '2024-01-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 200,
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 10
      },
      // Swing Trade (different days) - should be filtered out
      {
        datetime_entrada: '2024-01-15 09:00:00',
        datetime_saida: '2024-01-20 16:00:00',
        preco_entrada: 100,
        preco_saida: 200,
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 10
      }
    ]

    const history = processFiscalHistory(trades)

    // Should only include the Day Trade
    expect(history).toHaveLength(1)
    expect(history[0].tradesCount).toBe(1)
    // liquidoFiscal = bruto - custo = 1000 - 0 = 1000 (IRRF não deduzido da base)
    expect(history[0].lucroLiquido).toBe(1000)
  })
})

// ==========================================================================
// calculateFiscalSummary - Summary calculations
// ==========================================================================

describe('calculateFiscalSummary()', () => {
  it('should calculate totals from fiscal history', () => {
    const history = [
      { lucroLiquido: 5000, impostoDevido: 1000, darfAPagar: 950, prejuizoAcumulado: 0 },
      { lucroLiquido: -3200, impostoDevido: 0, darfAPagar: 0, prejuizoAcumulado: 3200 },
      { lucroLiquido: 4000, impostoDevido: 160, darfAPagar: 120, prejuizoAcumulado: 0 }
    ]

    const summary = calculateFiscalSummary(history)

    expect(summary.totalLucro).toBe(9000) // 5000 + 4000
    expect(summary.totalPrejuizo).toBe(3200)
    expect(summary.totalImpostoDevido).toBe(1160) // 1000 + 160
    expect(summary.totalDarfAPagar).toBe(1070) // 950 + 120
    expect(summary.prejuizoAcumuladoAtual).toBe(0)
    expect(summary.mesesComDarf).toBe(2)
  })

  it('should return zeros for empty history', () => {
    const summary = calculateFiscalSummary([])

    expect(summary.totalLucro).toBe(0)
    expect(summary.totalPrejuizo).toBe(0)
    expect(summary.totalDarfAPagar).toBe(0)
    expect(summary.prejuizoAcumuladoAtual).toBe(0)
  })
})

// ==========================================================================
// SWING TRADE TESTS
// ==========================================================================

import {
  isSwingTrade,
  calculateSwingDarfForMonth,
  groupTradesByMonthAndType,
  processConsolidatedFiscalHistory,
  calculateConsolidatedSummary,
  SWING_TRADE_EXEMPTION_LIMIT
} from '../math/fiscal'

describe('isSwingTrade()', () => {
  it('should return true for different-day entry and exit', () => {
    const trade = {
      datetime_entrada: '2024-01-15 09:30:00',
      datetime_saida: '2024-01-20 16:45:00'
    }
    expect(isSwingTrade(trade)).toBe(true)
  })

  it('should return false for same-day trade', () => {
    const trade = {
      datetime_entrada: '2024-01-15 09:30:00',
      datetime_saida: '2024-01-15 16:45:00'
    }
    expect(isSwingTrade(trade)).toBe(false)
  })

  it('should return false for trade without dates', () => {
    const trade = {
      datetime_entrada: null,
      datetime_saida: null
    }
    expect(isSwingTrade(trade)).toBe(false)
  })
})

describe('calculateSwingDarfForMonth()', () => {
  it('should apply 15% tax rate', () => {
    // Sales > R$20k, profit R$10000, no IRRF, no previous loss
    const result = calculateSwingDarfForMonth(10000, 0, 0, 25000)

    expect(result.isento).toBe(false)
    expect(result.baseTributavel).toBe(10000)
    expect(result.impostoDevido).toBe(1500) // 15% of 10000
    expect(result.darfAPagar).toBe(1500)
  })

  it('should be exempt when sales <= R$20k and profit > 0', () => {
    // Sales <= R$20k, profit R$5000
    const result = calculateSwingDarfForMonth(5000, 0, 0, 18000)

    expect(result.isento).toBe(true)
    expect(result.baseTributavel).toBe(0)
    expect(result.impostoDevido).toBe(0)
    expect(result.darfAPagar).toBe(0)
  })

  it('should maintain exemption limit at exactly R$20,000', () => {
    const result = calculateSwingDarfForMonth(5000, 0, 0, SWING_TRADE_EXEMPTION_LIMIT)

    expect(result.isento).toBe(true)
    expect(result.darfAPagar).toBe(0)
  })

  it('should NOT be exempt when sales > R$20k', () => {
    const result = calculateSwingDarfForMonth(5000, 0, 0, 20001)

    expect(result.isento).toBe(false)
    expect(result.impostoDevido).toBe(750) // 15% of 5000
  })

  it('should accumulate loss when result is negative', () => {
    const result = calculateSwingDarfForMonth(-2000, 0, 500, 15000)

    expect(result.isento).toBe(false)
    expect(result.darfAPagar).toBe(0)
    expect(result.prejuizoRestante).toBe(2500) // 2000 + 500
  })

  it('should compensate previous loss from profit (above exemption)', () => {
    const result = calculateSwingDarfForMonth(5000, 50, 2000, 25000)

    expect(result.isento).toBe(false)
    expect(result.baseTributavel).toBe(3000) // 5000 - 2000
    expect(result.impostoDevido).toBe(450) // 15% of 3000
    expect(result.darfAPagar).toBe(400) // 450 - 50 IRRF
    expect(result.prejuizoRestante).toBe(0)
  })

  it('should keep previous loss when exempt', () => {
    // Exempt month should not use previous loss
    const result = calculateSwingDarfForMonth(5000, 0, 2000, 15000)

    expect(result.isento).toBe(true)
    expect(result.prejuizoRestante).toBe(2000) // Unchanged
    expect(result.prejuizoUtilizado).toBe(0)
  })
})

describe('groupTradesByMonthAndType()', () => {
  it('should separate Day Trades and Swing Trades by month', () => {
    const trades = [
      // Day Trade in January
      {
        datetime_entrada: '2024-01-15 09:00:00',
        datetime_saida: '2024-01-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 110,
        qtd_contratos: 1,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      },
      // Swing Trade in January
      {
        datetime_entrada: '2024-01-10 09:00:00',
        datetime_saida: '2024-01-20 16:00:00',
        preco_entrada: 100,
        preco_saida: 120,
        qtd_contratos: 1,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      }
    ]

    const grouped = groupTradesByMonthAndType(trades)

    expect(grouped.has('2024-01')).toBe(true)
    expect(grouped.get('2024-01').dayTrades).toHaveLength(1)
    expect(grouped.get('2024-01').swingTrades).toHaveLength(1)
  })
})

describe('processConsolidatedFiscalHistory()', () => {
  it('should process Day Trades and Swing Trades separately', () => {
    const trades = [
      // Day Trade: R$1000 profit
      {
        datetime_entrada: '2024-01-15 09:00:00',
        datetime_saida: '2024-01-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 200,
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 10
      },
      // Swing Trade: R$500 profit, exempt (sales R$15000 < R$20k)
      {
        datetime_entrada: '2024-01-05 09:00:00',
        datetime_saida: '2024-01-20 16:00:00',
        preco_entrada: 100,
        preco_saida: 150, // 150 * 10 * 1 = 1500 bruto = sales volume
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      }
    ]

    const history = processConsolidatedFiscalHistory(trades)

    expect(history).toHaveLength(1)

    // Day Trade: liquidoFiscal = 1000 - 0 = 1000, imposto = 200, DARF = 200 - 10 = 190
    expect(history[0].dayTrade.lucroLiquido).toBe(1000)
    expect(history[0].dayTrade.darfAPagar).toBe(190)

    // Swing Trade (exempt)
    expect(history[0].swingTrade.lucroLiquido).toBe(500) // (150-100)*10*1 = 500
    expect(history[0].swingTrade.isento).toBe(true)
    expect(history[0].swingTrade.darfAPagar).toBe(0)

    // Total
    expect(history[0].totalDarfAPagar).toBe(190)
  })

  it('should keep separate loss accumulation for each type', () => {
    const trades = [
      // Day Trade: R$1000 loss in January
      {
        datetime_entrada: '2024-01-15 09:00:00',
        datetime_saida: '2024-01-15 16:00:00',
        preco_entrada: 200,
        preco_saida: 100, // -100 * 10 = -1000 loss
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      },
      // Swing Trade: R$500 loss in January
      {
        datetime_entrada: '2024-01-05 09:00:00',
        datetime_saida: '2024-01-20 16:00:00',
        preco_entrada: 150,
        preco_saida: 100, // -50 * 10 = -500 loss
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      },
      // Day Trade: R$1500 profit in February (should compensate R$1000)
      {
        datetime_entrada: '2024-02-15 09:00:00',
        datetime_saida: '2024-02-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 250, // 150 * 10 = 1500 profit
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 15
      }
    ]

    const history = processConsolidatedFiscalHistory(trades)

    expect(history).toHaveLength(2)

    // January: losses
    expect(history[0].dayTrade.prejuizoAcumulado).toBe(1000)
    expect(history[0].swingTrade.prejuizoAcumulado).toBe(500)

    // February: Day Trade profit compensates Day Trade loss only
    // liquidoFiscal = 1500 - 0 = 1500, compensar 1000, base = 500
    expect(history[1].dayTrade.lucroLiquido).toBe(1500)
    expect(history[1].dayTrade.prejuizoAnterior).toBe(1000)
    expect(history[1].dayTrade.baseTributavel).toBe(500)
    expect(history[1].dayTrade.prejuizoAcumulado).toBe(0)

    // Swing Trade loss should remain unchanged
    expect(history[1].swingTrade.prejuizoAcumulado).toBe(500)
  })

  it('should seed opening accumulated loss before platform trades', () => {
    const trades = [
      {
        datetime_entrada: '2024-03-15 09:00:00',
        datetime_saida: '2024-03-15 16:00:00',
        preco_entrada: 100,
        preco_saida: 200,
        qtd_contratos: 10,
        valor_tick: 1,
        tipo_operacao: 'Compra',
        custo_operacional: 0,
        irrf_descontado: 0
      }
    ]

    const history = processConsolidatedFiscalHistory(trades, {
      openingLossDayTrade: 800,
      openingLossSwingTrade: 200
    })

    expect(history).toHaveLength(1)
    expect(history[0].dayTrade.prejuizoAnterior).toBe(800)
    expect(history[0].dayTrade.lucroLiquido).toBe(1000)
    expect(history[0].dayTrade.baseTributavel).toBe(200)
    expect(history[0].dayTrade.prejuizoAcumulado).toBe(0)
    expect(history[0].swingTrade.prejuizoAnterior).toBe(200)
  })
})

describe('calculateConsolidatedSummary()', () => {
  it('should calculate totals for both trade types', () => {
    const history = [
      {
        dayTrade: { lucroLiquido: 5000, darfAPagar: 950, prejuizoAcumulado: 0 },
        swingTrade: { lucroLiquido: 2000, darfAPagar: 0, isento: true, prejuizoAcumulado: 0 },
        totalDarfAPagar: 950
      },
      {
        dayTrade: { lucroLiquido: -1000, darfAPagar: 0, prejuizoAcumulado: 1000 },
        swingTrade: { lucroLiquido: 3000, darfAPagar: 450, isento: false, prejuizoAcumulado: 0 },
        totalDarfAPagar: 450
      }
    ]

    const summary = calculateConsolidatedSummary(history)

    expect(summary.dayTrade.totalLucro).toBe(5000)
    expect(summary.dayTrade.totalPrejuizo).toBe(1000)
    expect(summary.dayTrade.totalDarf).toBe(950)
    expect(summary.dayTrade.prejuizoAtual).toBe(1000)

    expect(summary.swingTrade.totalLucro).toBe(5000) // 2000 + 3000
    expect(summary.swingTrade.totalDarf).toBe(450)
    expect(summary.swingTrade.mesesIsentos).toBe(1)

    expect(summary.totalDarfAPagar).toBe(1400) // 950 + 450
  })
})
