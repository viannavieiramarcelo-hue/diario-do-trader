import { getCurvePerformanceTone, getPerformanceHealthChartColors, PERFORMANCE_CHART_GRID_COLOR } from '../performanceHealth'

describe('performanceHealth', () => {
  it('classifica curva financeira negativa', () => {
    expect(getCurvePerformanceTone({ netResult: -100, equityCurve: { data: [10000, 9900] } }, 'financial')).toBe(
      'negative'
    )
  })

  it('classifica curva financeira excelente por retorno relativo', () => {
    expect(
      getCurvePerformanceTone({ netResult: 1000, equityCurve: { data: [10000, 11000] } }, 'financial')
    ).toBe('excellent')
  })

  it('classifica curva em R', () => {
    expect(getCurvePerformanceTone({ equityCurveR: { data: [0, -1.2] } }, 'r')).toBe('negative')
    expect(getCurvePerformanceTone({ equityCurveR: { data: [0, 3] } }, 'r')).toBe('positive')
    expect(getCurvePerformanceTone({ equityCurveR: { data: [0, 6] } }, 'r')).toBe('excellent')
  })

  it('expõe cores por tom', () => {
    expect(getPerformanceHealthChartColors('positive').line).toBe('#34d399')
  })

  it('mantém grade do gráfico em cinza neutro fixo', () => {
    expect(PERFORMANCE_CHART_GRID_COLOR).toBe('rgba(161, 161, 170, 0.05)')
  })
})
