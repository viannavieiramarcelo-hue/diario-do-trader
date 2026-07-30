/**
 * @jest-environment node
 */

import {
  computeBehavioralMetrics,
  formatDurationMs
} from '../stats/behavioralMetrics'

describe('behavioralMetrics', () => {
  it('formata duração em m/s e h/m', () => {
    expect(formatDurationMs(90_000)).toBe('1m 30s')
    expect(formatDurationMs(3_600_000)).toBe('1h')
    expect(formatDurationMs(3_900_000)).toBe('1h 5m')
  })

  it('calcula duração média de gain/loss e fator de custo', () => {
    const trades = [
      {
        tipo_operacao: 'Compra',
        preco_entrada: 100,
        preco_saida: 110,
        qtd_contratos: 1,
        valor_tick: 1,
        custo_operacional: 2,
        irrf_descontado: 0,
        datetime_entrada: '2025-01-01 10:00:00',
        datetime_saida: '2025-01-01 10:12:30'
      },
      {
        tipo_operacao: 'Compra',
        preco_entrada: 100,
        preco_saida: 90,
        qtd_contratos: 1,
        valor_tick: 1,
        custo_operacional: 1,
        irrf_descontado: 0,
        datetime_entrada: '2025-01-01 11:00:00',
        datetime_saida: '2025-01-01 11:45:00'
      }
    ]

    const m = computeBehavioralMetrics(trades)
    expect(m.durationGainLabel).toBe('12m 30s')
    expect(m.durationLossLabel).toBe('45m')
    // custos 3 / |bruto| 20 = 15%
    expect(m.costFactorPct).toBe(15)
  })
})
