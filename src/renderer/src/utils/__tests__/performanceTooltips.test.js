/* eslint-env jest */
/**
 * @jest-environment node
 */

import {
  matrixTooltip,
  MATRIX_TOOLTIPS,
  INSIGHT_STRIP_TOOLTIPS
} from '../performanceTooltips'

describe('performanceTooltips', () => {
  it('matrixTooltip mantém no máximo duas linhas quando há hint', () => {
    const text = matrixTooltip(MATRIX_TOOLTIPS.profitFactor, 'Dica curta.')
    expect(text.split('\n').length).toBeLessThanOrEqual(2)
  })

  it('definições base são linha única', () => {
    Object.values(MATRIX_TOOLTIPS).forEach((line) => {
      expect(line.split('\n').length).toBe(1)
    })
  })

  it('insight de timing menciona heatmap para dia agregado', () => {
    expect(INSIGHT_STRIP_TOOLTIPS.timing(4)).toMatch(/heatmap/i)
  })
})
