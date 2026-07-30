/**
 * @jest-environment node
 */

import { computeStatsData } from '../stats/computeStatsData'
import { filterTradesByDate } from '../stats/filterTradesByDate'
import { calculateWinRate } from '../math'

function makeClosedTrade(overrides = {}) {
  return {
    setup: 'Pullback',
    ativo: 'WIN',
    preco_entrada: 100,
    preco_saida: 102,
    preco_stop: 99,
    qtd_contratos: 1,
    valor_tick: 1,
    tipo_operacao: 'Compra',
    custo_operacional: 0,
    irrf_descontado: 0,
    datetime_entrada: '2026-01-15 10:00:00',
    ...overrides
  }
}

describe('computeStatsData', () => {
  it('retorna métricas básicas para trades fechados', () => {
    const trades = [makeClosedTrade(), makeClosedTrade({ preco_saida: 98 })]
    const stats = computeStatsData(trades, 10000)

    expect(stats.totalTrades).toBe(2)
    expect(stats.totalClosedTrades).toBe(2)
    expect(stats.winRate).toEqual(calculateWinRate(trades))
    expect(stats.netResult).toBe(0)
    expect(stats.equityCurve).toBeDefined()
    expect(stats.equityCurve.grossData).toHaveLength(stats.equityCurve.data.length)
    expect(stats.insightsBehavioral).toBeDefined()
  })

  it('lista vazia produz totais zerados', () => {
    const stats = computeStatsData([], 0)

    expect(stats.totalTrades).toBe(0)
    expect(stats.totalClosedTrades).toBe(0)
    expect(stats.netResult).toBe(0)
    expect(stats.behavioralMetrics.costFactorPct).toBeNull()
    expect(stats.behavioralMetrics.durationGainLabel).toBeNull()
    expect(stats.statsByHour).toEqual([])
    expect(stats.statsByDayOfWeek).toEqual([])
  })

  it('agrega timing por hora e dia da semana a partir de datetime_entrada', () => {
    const trades = [
      makeClosedTrade({
        datetime_entrada: '2026-01-15 10:30:00',
        preco_saida: 103
      }),
      makeClosedTrade({
        datetime_entrada: '2026-01-16 10:15:00',
        preco_saida: 101
      }),
      makeClosedTrade({
        datetime_entrada: '2026-01-19 14:00:00',
        preco_saida: 99
      })
    ]
    const stats = computeStatsData(trades, 10000)

    const hour10 = stats.statsByHour.find((row) => row.name === '10:00')
    const hour14 = stats.statsByHour.find((row) => row.name === '14:00')
    expect(hour10?.totalTrades).toBe(2)
    expect(hour14?.totalTrades).toBe(1)

    const thursday = stats.statsByDayOfWeek.find((row) => row.name === 'Quinta-feira')
    const friday = stats.statsByDayOfWeek.find((row) => row.name === 'Sexta-feira')
    const monday = stats.statsByDayOfWeek.find((row) => row.name === 'Segunda-feira')
    expect(thursday?.totalTrades).toBe(1)
    expect(friday?.totalTrades).toBe(1)
    expect(monday?.totalTrades).toBe(1)
  })
})

describe('filterTradesByDate', () => {
  it('mantém todos os trades quando range é all', () => {
    const trades = [makeClosedTrade()]
    const filtered = filterTradesByDate(trades, { range: 'all' })
    expect(filtered).toHaveLength(1)
  })
})
