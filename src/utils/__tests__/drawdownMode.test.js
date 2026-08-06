/**
 * @jest-environment node
 */

import {
  DRAWDOWN_MODE_ELIGIBLE_DAYS,
  buildDrawdownDiagnosis,
  isDrawdownModeEligible,
  parseDrawdownModePreference
} from '../drawdownMode'

describe('drawdownMode', () => {
  describe('parseDrawdownModePreference()', () => {
    it('aceita booleanos e strings verdadeiras', () => {
      expect(parseDrawdownModePreference(true)).toBe(true)
      expect(parseDrawdownModePreference('true')).toBe(true)
      expect(parseDrawdownModePreference('TRUE')).toBe(true)
      expect(parseDrawdownModePreference(1)).toBe(true)
      expect(parseDrawdownModePreference('1')).toBe(true)
    })

    it('rejeita falsy e valores inválidos', () => {
      expect(parseDrawdownModePreference(false)).toBe(false)
      expect(parseDrawdownModePreference(null)).toBe(false)
      expect(parseDrawdownModePreference(0)).toBe(false)
      expect(parseDrawdownModePreference('false')).toBe(false)
      expect(parseDrawdownModePreference('')).toBe(false)
    })
  })

  describe('isDrawdownModeEligible()', () => {
    it(`exige inDrawdown com pelo menos ${DRAWDOWN_MODE_ELIGIBLE_DAYS} dias`, () => {
      expect(
        isDrawdownModeEligible({
          inDrawdown: true,
          currentDrawdown: 100,
          daysInCurrentDrawdown: DRAWDOWN_MODE_ELIGIBLE_DAYS
        })
      ).toBe(true)

      expect(
        isDrawdownModeEligible({
          inDrawdown: true,
          currentDrawdown: 100,
          daysInCurrentDrawdown: DRAWDOWN_MODE_ELIGIBLE_DAYS - 1
        })
      ).toBe(false)

      expect(
        isDrawdownModeEligible({
          inDrawdown: false,
          currentDrawdown: 0,
          daysInCurrentDrawdown: 10
        })
      ).toBe(false)
    })

    it('usa daysSinceValley como fallback', () => {
      expect(
        isDrawdownModeEligible({
          inDrawdown: true,
          currentDrawdown: 50,
          daysInCurrentDrawdown: null,
          daysSinceValley: 5
        })
      ).toBe(true)
    })
  })

  describe('buildDrawdownDiagnosis()', () => {
    it('prioriza sequência de perdas', () => {
      const text = buildDrawdownDiagnosis({
        dd: {
          inDrawdown: true,
          daysInCurrentDrawdown: 5,
          currentDrawdownPct: 4
        },
        streaks: { currentStreak: { type: 'loss', length: 3 }, expectedMaxLossStreak: 5 }
      })
      expect(text).toContain('3 perdas')
      expect(text).toMatch(/risco|narrativa/i)
    })

    it('usa dias e % quando não há loss streak relevante', () => {
      const text = buildDrawdownDiagnosis({
        dd: {
          inDrawdown: true,
          daysInCurrentDrawdown: 4,
          currentDrawdownPct: 3.5
        },
        streaks: { currentStreak: { type: 'win', length: 1 } }
      })
      expect(text).toContain('4 dias')
      expect(text).toContain('−3.5%')
      expect(text).toMatch(/opcional/i)
    })

    it('explica saída do drawdown', () => {
      expect(buildDrawdownDiagnosis({ dd: { inDrawdown: false } })).toMatch(/Fora do drawdown/i)
    })
  })
})
