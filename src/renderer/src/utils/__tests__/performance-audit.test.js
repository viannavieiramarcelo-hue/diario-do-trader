/* eslint-env jest */
/**
 * Testes da auditoria Performance — Fase 0/1
 * Setup com P&L acumulado, Próximas Ações e congruência básica.
 *
 * @jest-environment node
 */

import {
  calculateStatsBySetup,
  calculateWinRate,
  calculateMaxDrawdown,
  calculateBreakevenR,
  calculateExpectancyInR,
  calculateStreaks,
  calculateDirectionalStats,
  buildNextActions
} from '../math'

/** Trade fechado com R válido (stop 1 pt, tick 1, 1 contrato). */
function makeClosedTrade(overrides = {}) {
  const isLoss = overrides.liquidoSign === 'loss'
  const isBreakeven = overrides.liquidoSign === 'breakeven'
  const preco_saida = isBreakeven ? 100 : isLoss ? 99 : 102

  return {
    setup: 'Pullback',
    preco_entrada: 100,
    preco_saida,
    preco_stop: 99,
    qtd_contratos: 1,
    valor_tick: 1,
    tipo_operacao: 'Compra',
    custo_operacional: 0,
    irrf_descontado: 0,
    datetime_entrada: '2026-01-15 10:00:00',
    ...overrides,
    liquidoSign: undefined
  }
}

describe('calculateStatsBySetup() — auditoria Fase 1', () => {
  it('inclui result com soma do líquido dos trades fechados', () => {
    const trades = [
      makeClosedTrade({ preco_saida: 102 }),
      makeClosedTrade({ preco_saida: 102 }),
      makeClosedTrade({ preco_saida: 99 })
    ]
    const rows = calculateStatsBySetup(trades)
    expect(rows).toHaveLength(1)
    expect(rows[0].setup).toBe('Pullback')
    expect(rows[0].result).toBe(3) // +2 +2 -1
    expect(typeof rows[0].expectancy).toBe('number')
    expect(rows[0].tradesAnalisadosR).toBe(3)
  })

  it('ignora trades abertos no result (líquido zero)', () => {
    const trades = [
      makeClosedTrade({ preco_saida: 102 }),
      { ...makeClosedTrade(), preco_saida: null }
    ]
    const rows = calculateStatsBySetup(trades)
    expect(rows[0].totalTrades).toBe(2)
    expect(rows[0].result).toBe(2)
  })
})

describe('buildNextActions() — setup negativo', () => {
  const baseStats = {
    totalTrades: 12,
    directionalStats: {
      long: { count: 0, result: 0 },
      short: { count: 0, result: 0 }
    },
    statsByContextoMercado: [],
    statsByEstadoEmocional: [],
    statsByNotaExecucao: [],
    insightsTiming: [],
    maxDrawdown: { inDrawdown: false },
    streaks: { currentStreak: { type: 'win', length: 1 } },
    efficiencyIndex: { value: 50 },
    averageExcursions: { mfeCount: 0 }
  }

  it('gera ação quando setup tem expectancy < -0.15R e result negativo', () => {
    const stats = {
      ...baseStats,
      statsBySetup: [
        {
          setup: 'Rompimento Falso',
          totalTrades: 12,
          expectancy: -0.25,
          result: -1500,
          winRate: 35
        }
      ]
    }
    const actions = buildNextActions(stats, { topN: 5 })
    const setupAction = actions.find((a) => a.id.startsWith('setup-neg-'))
    expect(setupAction).toBeDefined()
    expect(setupAction.title).toContain('Rompimento Falso')
    expect(setupAction.cta.action).toBe('go-diary-setup:Rompimento Falso')
    expect(setupAction.detail).toMatch(/prejuízo acumulado/i)
  })

  it('não gera ação se expectancy negativa mas result positivo (campo ausente antes)', () => {
    const stats = {
      ...baseStats,
      statsBySetup: [
        {
          setup: 'Sorte Inicial',
          totalTrades: 12,
          expectancy: -0.2,
          winRate: 40
          // sem result — simula payload legado
        }
      ]
    }
    const actions = buildNextActions(stats, { topN: 5 })
    expect(actions.find((a) => a.id.startsWith('setup-neg-'))).toBeUndefined()
  })

  it('ação de categorização usa copy preventiva (Fase 4)', () => {
    const stats = {
      totalTrades: 20,
      directionalStats: { long: { count: 0, result: 0 }, short: { count: 0, result: 0 } },
      statsBySetup: [],
      statsByContextoMercado: [{ name: 'Não Informado', totalTrades: 12 }],
      statsByEstadoEmocional: [],
      statsByNotaExecucao: [],
      insightsTiming: [],
      streaks: { currentStreak: { type: 'win', length: 1 } },
      efficiencyIndex: { value: 50 },
      averageExcursions: { mfeCount: 0 },
      maxDrawdown: { inDrawdown: false }
    }
    const actions = buildNextActions(stats, { topN: 5 })
    const tag = actions.find((a) => a.id === 'categorize-trades')
    expect(tag?.title).toMatch(/Completar categorias/i)
    expect(tag?.detail).toMatch(/fechar o próximo trade/i)
  })

  it('prioriza insight de timing severo acima de oportunidades fracas', () => {
    const stats = {
      ...baseStats,
      statsBySetup: [
        {
          setup: 'Escalar',
          totalTrades: 8,
          expectancy: 0.35,
          result: 200
        }
      ],
      insightsTiming: [
        {
          id: 'tm-horario-14:00',
          severity: 'high',
          text: 'Horário «14:00»: expectativa -0.30R (8 trades) vs global +0.10R.'
        }
      ]
    }
    const actions = buildNextActions(stats, { topN: 3 })
    const timing = actions.find((a) => a.category === 'timing')
    expect(timing).toBeDefined()
    expect(timing.priority).toBeGreaterThanOrEqual(55)
    expect(timing.tone).toBe('danger')
  })
})

describe('calculateBreakevenR() — auditoria Fase 2', () => {
  it('média de custos e de 1R só sobre fechados com stop/risco válido', () => {
    const closed = makeClosedTrade({ custo_operacional: 2 })
    const open = { ...makeClosedTrade(), preco_saida: null }
    const noStop = { ...makeClosedTrade(), preco_stop: null, preco_saida: 102 }

    const be = calculateBreakevenR([open, noStop, closed, closed])
    // 2 trades elegíveis, custo 2 cada, risco 1R → avgCost 2, avgRisk 1 → 2.0R
    expect(be).toBe(2)
  })

  it('retorna 0 sem trades fechados com risco', () => {
    expect(calculateBreakevenR([{ ...makeClosedTrade(), preco_saida: null }])).toBe(0)
  })
})

describe('amostra fechados vs R válido — Fase 2', () => {
  it('totalValidRTrades ignora abertos e trades sem stop', () => {
    const trades = [
      makeClosedTrade({ preco_saida: 102 }),
      makeClosedTrade({ preco_saida: 99 }),
      { ...makeClosedTrade(), preco_saida: null },
      { ...makeClosedTrade(), preco_stop: null, preco_saida: 102 }
    ]
    const closed = trades.filter((t) => t.preco_saida != null).length
    const rValid = calculateExpectancyInR(trades).tradesAnalisados
    expect(closed).toBe(3)
    expect(rValid).toBe(2)
  })
})

describe('calculateStreaks() — breakeven neutro (Fase 3)', () => {
  it('breakeven quebra sequência — perda isolada após V, BE, D', () => {
    const trades = [
      { ...makeClosedTrade({ preco_saida: 102 }), datetime_entrada: '2026-01-01 10:00:00' },
      { ...makeClosedTrade({ preco_saida: 102 }), datetime_entrada: '2026-01-02 10:00:00' },
      {
        ...makeClosedTrade({ liquidoSign: 'breakeven' }),
        datetime_entrada: '2026-01-03 10:00:00'
      },
      { ...makeClosedTrade({ liquidoSign: 'loss' }), datetime_entrada: '2026-01-04 10:00:00' }
    ]
    const streaks = calculateStreaks(trades, 50)
    expect(streaks.currentStreak).toEqual({ type: 'loss', length: 1 })
    expect(streaks.maxLossStreak).toBe(1)
  })

  it('último trade breakeven zera sequência atual', () => {
    const trades = [
      { ...makeClosedTrade({ preco_saida: 99 }), datetime_entrada: '2026-01-01 10:00:00' },
      {
        ...makeClosedTrade({ liquidoSign: 'breakeven' }),
        datetime_entrada: '2026-01-02 10:00:00'
      }
    ]
    const streaks = calculateStreaks(trades, 50)
    expect(streaks.currentStreak).toEqual({ type: null, length: 0 })
  })
})

describe('calculateDirectionalStats() — taxa alinhada (Fase 3)', () => {
  it('winRate por lado exclui breakeven do denominador', () => {
    const trades = [
      { ...makeClosedTrade({ preco_saida: 102, tipo_operacao: 'Compra' }) },
      { ...makeClosedTrade({ liquidoSign: 'breakeven', tipo_operacao: 'Compra' }) },
      { ...makeClosedTrade({ liquidoSign: 'loss', tipo_operacao: 'Compra' }) }
    ]
    const dir = calculateDirectionalStats(trades)
    expect(dir.long.wins).toBe(1)
    expect(dir.long.losses).toBe(1)
    expect(dir.long.breakeven).toBe(1)
    expect(dir.long.winRate).toBe(50)
  })
})

describe('drawdown atual — daysInCurrentDrawdown (Fase 3)', () => {
  it('conta dias desde o vale após o último pico, não o vale do DD máximo histórico', () => {
    const bigLoss = {
      ...makeClosedTrade({ preco_entrada: 100, preco_saida: 90, preco_stop: 89 }),
      datetime_entrada: '2026-01-01 10:00:00',
      datetime_saida: '2026-01-01 11:00:00'
    }
    const recover = {
      ...makeClosedTrade({ preco_entrada: 90, preco_saida: 110, preco_stop: 89 }),
      datetime_entrada: '2026-02-01 10:00:00',
      datetime_saida: '2026-02-01 11:00:00'
    }
    const smallDd = {
      ...makeClosedTrade({ preco_saida: 99 }),
      datetime_entrada: '2026-02-10 10:00:00',
      datetime_saida: '2026-02-10 11:00:00'
    }

    const dd = calculateMaxDrawdown([bigLoss, recover, smallDd], 10000)
    expect(dd.inDrawdown).toBe(true)
    expect(dd.daysInCurrentDrawdown).toBe(0)
    const historicalValley = new Date(dd.valleyDate)
    const currentValley = new Date(dd.currentValleyDate)
    expect(currentValley.getTime()).toBeGreaterThan(historicalValley.getTime())
  })
})

describe('buildNextActions() — drawdown longo', () => {
  it('usa daysInCurrentDrawdown para alerta de DD prolongado', () => {
    const stats = {
      totalTrades: 20,
      directionalStats: { long: { count: 0, result: 0 }, short: { count: 0, result: 0 } },
      statsBySetup: [],
      statsByContextoMercado: [],
      statsByEstadoEmocional: [],
      statsByNotaExecucao: [],
      insightsTiming: [],
      streaks: { currentStreak: { type: 'win', length: 1 } },
      efficiencyIndex: { value: 50 },
      averageExcursions: { mfeCount: 0 },
      maxDrawdown: {
        inDrawdown: true,
        currentDrawdown: 500,
        currentDrawdownPct: 5,
        daysInCurrentDrawdown: 10,
        daysSinceValley: 45
      }
    }
    const actions = buildNextActions(stats, { topN: 5 })
    const ddAction = actions.find((a) => a.id === 'dd-long-running')
    expect(ddAction).toBeDefined()
    expect(ddAction.detail).toContain('10 dias')
    expect(ddAction.detail).not.toContain('45 dias')
  })
})

describe('congruência básica — win rate e drawdown', () => {
  it('win rate exclui breakeven do denominador', () => {
    const trades = [
      makeClosedTrade({ preco_saida: 102 }),
      makeClosedTrade({ liquidoSign: 'breakeven' }),
      makeClosedTrade({ liquidoSign: 'loss' })
    ]
    const wr = calculateWinRate(trades)
    expect(wr.wins).toBe(1)
    expect(wr.losses).toBe(1)
    expect(wr.breakeven).toBe(1)
    expect(wr.percentage).toBe(50)
  })

  it('max drawdown recovery usa capital inicial no cálculo de recuperação', () => {
    const trades = [
      { ...makeClosedTrade({ preco_saida: 99 }), datetime_entrada: '2026-01-01 10:00:00' },
      { ...makeClosedTrade({ preco_saida: 102 }), datetime_entrada: '2026-01-02 10:00:00' },
      { ...makeClosedTrade({ preco_saida: 102 }), datetime_entrada: '2026-01-03 10:00:00' }
    ]
    const dd = calculateMaxDrawdown(trades, 10000)
    expect(dd.peak).toBeGreaterThanOrEqual(10000)
    expect(dd.recoveryDate).not.toBeNull()
  })
})
