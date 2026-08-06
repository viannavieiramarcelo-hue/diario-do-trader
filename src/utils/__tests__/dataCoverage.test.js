/**
 * @jest-environment node
 */

import {
  MIN_DATA_COVERAGE,
  MAX_MISSING_OPTIONAL_DATA,
  UNCATEGORIZED_THRESHOLD,
  COVERAGE_POLICIES,
  computeDataCoverage,
  meetsCoverage,
  missingCount,
  coveragePercent,
  coveragePendingLabel,
  evaluateCoverage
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
  it('exporta limiares e políticas', () => {
    expect(MIN_DATA_COVERAGE).toBe(0.75)
    expect(MAX_MISSING_OPTIONAL_DATA).toBe(4)
    expect(UNCATEGORIZED_THRESHOLD).toBe(0.3)
    expect(COVERAGE_POLICIES.stop.recentMinPct).toBe(0.8)
  })

  it('retorna false com lista vazia', () => {
    const coverage = computeDataCoverage([])
    expect(coverage.closed).toBe(0)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
    expect(coveragePercent(coverage, 'stop')).toBe(0)
  })

  it('bloqueia trailing gap (5+ incompletos consecutivos no fim)', () => {
    const ordered = [
      ...Array.from({ length: 100 }, (_, i) =>
        makeClosedTrade({
          datetime_entrada: `2026-01-01 ${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00`,
          datetime_saida: `2026-01-01 ${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:30`
        })
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeClosedTrade({
          preco_stop: null,
          preco_alvo: null,
          setup: '',
          seguiu_plano: null,
          datetime_entrada: `2026-02-01 10:${String(i).padStart(2, '0')}:00`,
          datetime_saida: `2026-02-01 11:${String(i).padStart(2, '0')}:00`
        })
      )
    ]

    const coverage = computeDataCoverage(ordered)
    expect(coverage.closed).toBe(105)
    expect(coverage.trailingMissing.stop).toBe(5)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
    expect(evaluateCoverage(coverage, 'stop').code).toBe('trailing_gap')
    expect(coveragePendingLabel(coverage, 'stop')).toMatch(/recentes|incompletos/i)
  })

  it('permite até 4 incompletos trailing quando global e recente ok', () => {
    const ordered = [
      ...Array.from({ length: 100 }, (_, i) =>
        makeClosedTrade({
          datetime_entrada: `2026-01-01 ${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00`,
          datetime_saida: `2026-01-01 ${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:30`
        })
      ),
      ...Array.from({ length: 4 }, (_, i) =>
        makeClosedTrade({
          preco_stop: null,
          preco_alvo: null,
          datetime_entrada: `2026-02-01 10:${String(i).padStart(2, '0')}:00`,
          datetime_saida: `2026-02-01 11:${String(i).padStart(2, '0')}:00`
        })
      )
    ]
    const coverage = computeDataCoverage(ordered)

    expect(missingCount(coverage, 'stop')).toBe(4)
    expect(coverage.trailingMissing.stop).toBe(4)
    // recent 20 = 16 with stop + 4 without → 80% exactly at stop.recentMinPct
    expect(meetsCoverage(coverage, 'stop')).toBe(true)
  })

  it('detecta drift recente mesmo com histórico bom', () => {
    const ordered = [
      ...Array.from({ length: 80 }, (_, i) =>
        makeClosedTrade({
          datetime_entrada: `2026-01-01 ${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:00`,
          datetime_saida: `2026-01-01 ${String(Math.floor(i / 60)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}:30`
        })
      ),
      // 20 recentes só quantitativos — mas trailing seria 20, pega trailing_gap primeiro
      ...Array.from({ length: 20 }, (_, i) =>
        makeClosedTrade({
          preco_stop: null,
          preco_alvo: null,
          setup: '',
          seguiu_plano: null,
          datetime_entrada: `2026-03-01 10:${String(i).padStart(2, '0')}:00`,
          datetime_saida: `2026-03-01 11:${String(i).padStart(2, '0')}:00`
        })
      )
    ]
    const coverage = computeDataCoverage(ordered)
    expect(coverage.pctStop).toBe(0.8)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
    expect(['trailing_gap', 'recent_drift']).toContain(evaluateCoverage(coverage, 'stop').code)
  })

  it('20/100 com stop → cobertura insuficiente', () => {
    const trades = Array.from({ length: 100 }, (_, i) =>
      makeClosedTrade(
        i < 20
          ? {
              datetime_entrada: `2026-01-01 10:${String(i).padStart(2, '0')}:00`,
              datetime_saida: `2026-01-01 11:${String(i).padStart(2, '0')}:00`
            }
          : {
              preco_stop: null,
              preco_alvo: null,
              setup: '',
              seguiu_plano: null,
              datetime_entrada: `2026-02-01 10:${String(i % 60).padStart(2, '0')}:00`,
              datetime_saida: `2026-02-01 11:${String(i % 60).padStart(2, '0')}:00`
            }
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
      makeClosedTrade({ datetime_entrada: '2026-01-01 10:00:00', datetime_saida: '2026-01-01 11:00:00' }),
      makeClosedTrade({
        preco_saida: null,
        preco_stop: null,
        datetime_entrada: '2026-01-02 10:00:00'
      }),
      makeClosedTrade({
        preco_stop: null,
        preco_alvo: null,
        datetime_entrada: '2026-01-03 10:00:00',
        datetime_saida: '2026-01-03 11:00:00'
      })
    ]
    const coverage = computeDataCoverage(trades)

    expect(coverage.closed).toBe(2)
    expect(coverage.withStop).toBe(1)
    expect(coverage.pctStop).toBeCloseTo(0.5)
    expect(meetsCoverage(coverage, 'stop')).toBe(false)
  })

  it('target exige stop e alvo', () => {
    const trades = [
      makeClosedTrade({
        preco_alvo: null,
        datetime_entrada: '2026-01-01 10:00:00',
        datetime_saida: '2026-01-01 11:00:00'
      }),
      makeClosedTrade({
        datetime_entrada: '2026-01-02 10:00:00',
        datetime_saida: '2026-01-02 11:00:00'
      }),
      makeClosedTrade({
        datetime_entrada: '2026-01-03 10:00:00',
        datetime_saida: '2026-01-03 11:00:00'
      })
    ]
    const coverage = computeDataCoverage(trades)

    expect(coverage.withTarget).toBe(2)
    expect(coverage.pctTarget).toBeCloseTo(2 / 3)
    expect(meetsCoverage(coverage, 'target')).toBe(false)
  })

  it('evaluateCoverage inclui CTA e motivo legível', () => {
    const coverage = computeDataCoverage([])
    const gate = evaluateCoverage(coverage, 'stop', 'a Expectativa Líquida')
    expect(gate.ok).toBe(false)
    expect(gate.ctaLabel).toBe('Completar no Diário')
    expect(gate.reason.length).toBeGreaterThan(20)
    expect(gate.title).toMatch(/Expectativa/i)
    expect(gate.reason).not.toMatch(/abandonado/i)
  })

  it('evaluateCoverage usa tom de progresso e CTA de 10s no sinal comportamental', () => {
    const ordered = [
      ...Array.from({ length: 20 }, (_, i) =>
        makeClosedTrade({
          datetime_entrada: `2026-01-01 10:${String(i).padStart(2, '0')}:00`,
          datetime_saida: `2026-01-01 11:${String(i).padStart(2, '0')}:00`
        })
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        makeClosedTrade({
          estado_emocional: null,
          contexto_mercado: null,
          setup: '',
          seguiu_plano: null,
          datetime_entrada: `2026-02-01 10:${String(i).padStart(2, '0')}:00`,
          datetime_saida: `2026-02-01 11:${String(i).padStart(2, '0')}:00`
        })
      )
    ]
    const coverage = computeDataCoverage(ordered)
    const emotion = evaluateCoverage(coverage, 'emotion', 'os insights de emoção')

    expect(emotion.ok).toBe(false)
    expect(emotion.code).toBe('trailing_gap')
    expect(emotion.ctaLabel).toBe('Completar em 10s')
    expect(emotion.reason).toMatch(/destravar/i)
    expect(emotion.reason).not.toMatch(/abandonado/i)
    expect(emotion.pendingLabel).toMatch(/Faltam|\+/i)
    expect(emotion.ctaHint).toMatch(/Completar em 10s/i)
  })
})

describe('planAdherence.hasData com cobertura', () => {
  it('hasData false quando há drift de plano no fim', () => {
    const trades = [
      ...Array.from({ length: 15 }, (_, i) =>
        makeClosedTrade({
          seguiu_plano: true,
          datetime_entrada: `2026-01-01 10:${String(i).padStart(2, '0')}:00`,
          datetime_saida: `2026-01-01 11:${String(i).padStart(2, '0')}:00`
        })
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeClosedTrade({
          seguiu_plano: null,
          datetime_entrada: `2026-02-01 10:${String(i).padStart(2, '0')}:00`,
          datetime_saida: `2026-02-01 11:${String(i).padStart(2, '0')}:00`
        })
      )
    ]
    const adherence = calculatePlanAdherence(trades)

    expect(adherence.totalWithoutData).toBe(5)
    expect(adherence.hasData).toBe(false)
  })

  it('hasData true com cobertura de plano saudável', () => {
    const trades = Array.from({ length: 20 }, (_, i) =>
      makeClosedTrade({
        seguiu_plano: i < 18 ? true : null,
        datetime_entrada: `2026-01-01 10:${String(i).padStart(2, '0')}:00`,
        datetime_saida: `2026-01-01 11:${String(i).padStart(2, '0')}:00`
      })
    )
    const adherence = calculatePlanAdherence(trades)

    expect(adherence.totalWithData).toBe(18)
    expect(adherence.totalWithoutData).toBe(2)
    expect(adherence.hasData).toBe(true)
  })
})

describe('computeStatsData.dataCoverage', () => {
  it('anexa dataCoverage com série recente ao resultado', () => {
    const trades = [
      makeClosedTrade({
        datetime_entrada: '2026-01-01 10:00:00',
        datetime_saida: '2026-01-01 11:00:00'
      }),
      makeClosedTrade({
        preco_saida: 98,
        datetime_entrada: '2026-01-02 10:00:00',
        datetime_saida: '2026-01-02 11:00:00'
      })
    ]
    const stats = computeStatsData(trades, 10000)

    expect(stats.dataCoverage).toBeDefined()
    expect(stats.dataCoverage.closed).toBe(2)
    expect(stats.dataCoverage.recentSeries.stop).toHaveLength(2)
    expect(stats.totalClosedTrades).toBe(2)
    expect(meetsCoverage(stats.dataCoverage, 'stop')).toBe(true)
  })
})
