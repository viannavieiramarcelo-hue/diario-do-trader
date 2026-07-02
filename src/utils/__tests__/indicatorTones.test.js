import {
  getProfitFactorTone,
  getExpectancyTone,
  getDisciplineTone,
  getRiskOfRuinTone,
  getIndicatorsSystemHealth
} from '../indicatorTones'

describe('indicatorTones', () => {
  it('classifica fator de lucro', () => {
    expect(getProfitFactorTone(0.8)).toBe('poor')
    expect(getProfitFactorTone(1.2)).toBe('caution')
    expect(getProfitFactorTone(1.85)).toBe('good')
    expect(getProfitFactorTone(2.1)).toBe('excellent')
  })

  it('classifica expectativa líquida em R', () => {
    expect(getExpectancyTone(-0.05)).toBe('poor')
    expect(getExpectancyTone(0.04)).toBe('caution')
    expect(getExpectancyTone(0.15)).toBe('good')
    expect(getExpectancyTone(0.34)).toBe('excellent')
  })

  it('classifica disciplina/aderência', () => {
    expect(getDisciplineTone(42)).toBe('poor')
    expect(getDisciplineTone(62)).toBe('caution')
    expect(getDisciplineTone(78)).toBe('good')
    expect(getDisciplineTone(92)).toBe('excellent')
  })

  it('classifica risco de ruína (menor é melhor)', () => {
    expect(getRiskOfRuinTone(15)).toBe('poor')
    expect(getRiskOfRuinTone(8)).toBe('caution')
    expect(getRiskOfRuinTone(3.2)).toBe('good')
    expect(getRiskOfRuinTone(0.5)).toBe('excellent')
  })

  it('agrega saúde do card', () => {
    expect(getIndicatorsSystemHealth(['poor', 'poor'])).toBe('negative')
    expect(getIndicatorsSystemHealth(['caution', 'good'])).toBe('neutral')
    expect(getIndicatorsSystemHealth(['good', 'good', 'excellent'])).toBe('positive')
    expect(getIndicatorsSystemHealth(['excellent', 'excellent'])).toBe('excellent')
  })
})
