/**
 * @jest-environment node
 */

import {
  MIN_DATA_COVERAGE,
  MAX_MISSING_OPTIONAL_DATA,
  UNCATEGORIZED_THRESHOLD,
  computeDataCoverage,
  meetsCoverage,
  missingCount,
  coveragePercent
} from '../stats/dataCoverage'
import { calculatePlanAdherence } from '../math/advanced'
import { computeStatsData } from '../stats/computeStatsData'

function makeClosedTrade(overrides = {}) {
  return {
    setup: 'Pullback',
    ativo: 'WIN',
    preco_entrada: 100,
    preco_saida: 102,
    preco_stop: 99,
    preco_alvo: 104,
    qtd_contratos: 1,
    valor_tick: 1,
    tipo_operacao: 'Compra',
    custo_operacional: 0,
    irrf_descontado: 0,
    datetime_entrada: '2026-01-15 10:00:00',
    seguiu_plano: true,
    estado_emocional: 'Calmo',
    contexto_mercado: 'Tendência',
    ...overrides
  }
}

describe('dataCoverage', () => {
  it('exporta limiares de cobertura', () => {
    expect(MIN_DATA_COVERAGE).toBe(0.7)
    expect(MAX_MISSING_OPTIONAL_DATA).toBe(4)
    expect(UNCATEGORIZED_THRESHOLD).toBe(0.3)
  })

  it('retorna false com lista vazia', () => {
    const coverage = computeDataCoverage([])
    expect(coverage.closed).toBe(0)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
    expect(coveragePercent(coverage, 'stop')).toBe(0)
  })

  it('bloqueia a partir do 5º trade sem o dado (mesmo com % alta)', () => {
    const trades = [
      ...Array.from({ length: 100 }, () => makeClosedTrade()),
      ...Array.from({ length: 5 }, () =>
        makeClosedTrade({ preco_stop: null, preco_alvo: null, setup: '', seguiu_plano: null })
      )
    ]
    const coverage = computeDataCoverage(trades)

    expect(coverage.closed).toBe(105)
    expect(missingCount(coverage, 'stop')).toBe(5)
    expect(coverage.pctStop).toBeGreaterThan(0.9)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
  })

  it('permite até 4 trades sem o dado quando % ≥ 70%', () => {
    const trades = [
      ...Array.from({ length: 100 }, () => makeClosedTrade()),
      ...Array.from({ length: 4 }, () =>
        makeClosedTrade({ preco_stop: null, preco_alvo: null })
      )
    ]
    const coverage = computeDataCoverage(trades)

    expect(missingCount(coverage, 'stop')).toBe(4)
    expect(meetsCoverage(coverage, 'stop')).toBe(true)
  })

  it('20/100 com stop → cobertura insuficiente por % e por incompletos', () => {
    const trades = Array.from({ length: 100 }, (_, i) =>
      makeClosedTrade(
        i < 20
          ? {}
          : { preco_stop: null, preco_alvo: null, setup: '', seguiu_plano: null }
      )
    )
    const coverage = computeDataCoverage(trades)

    expect(coverage.closed).toBe(100)
    expect(coverage.withStop).toBe(20)
    expect(coverage.pctStop).toBeCloseTo(0.2)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
  })

  it('ignora trades abertos no denominador', () => {
    const trades = [
      makeClosedTrade(),
      makeClosedTrade({ preco_saida: null, preco_stop: null }),
      makeClosedTrade({ preco_stop: null, preco_alvo: null })
    ]
    const coverage = computeDataCoverage(trades)

    expect(coverage.closed).toBe(2)
    expect(coverage.withStop).toBe(1)
    expect(coverage.pctStop).toBeCloseTo(0.5)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
  })

  it('target exige stop e alvo', () => {
    const trades = [
      makeClosedTrade({ preco_alvo: null }),
      makeClosedTrade(),
      makeClosedTrade()
    ]
    const coverage = computeDataCoverage(trades)

    expect(coverage.withTarget).toBe(2)
    expect(coverage.pctTarget).toBeCloseTo(2 / 3)
    expect(meetsCoverage(coverage, 'target')).toBe(false)
  })
})

describe('planAdherence.hasData com cobertura', () => {
  it('hasData false quando há 5+ sem seguiu_plano', () => {
    const trades = Array.from({ length: 20 }, (_, i) =>
      makeClosedTrade(i < 15 ? { seguiu_plano: true } : { seguiu_plano: null })
    )
    const adherence = calculatePlanAdherence(trades)

    expect(adherence.totalWithoutData).toBe(5)
    expect(adherence.hasData).toBe(false)
  })

  it('hasData true com ≤4 incompletos e % ≥ 70%', () => {
    const trades = Array.from({ length: 10 }, (_, i) =>
      makeClosedTrade(i < 7 ? { seguiu_plano: true } : { seguiu_plano: null })
    )
    const adherence = calculatePlanAdherence(trades)

    expect(adherence.totalWithData).toBe(7)
    expect(adherence.totalWithoutData).toBe(3)
    expect(adherence.hasData).toBe(true)
  })
})

describe('computeStatsData.dataCoverage', () => {
  it('anexa dataCoverage ao resultado', () => {
    const trades = [makeClosedTrade(), makeClosedTrade({ preco_saida: 98 })]
    const stats = computeStatsData(trades, 10000)

    expect(stats.dataCoverage).toBeDefined()
    expect(stats.dataCoverage.closed).toBe(2)
    expect(stats.dataCoverage.maxMissing).toBe(4)
    expect(stats.totalClosedTrades).toBe(2)
    expect(meetsCoverage(stats.dataCoverage, 'stop')).toBe(true)
  })
})
