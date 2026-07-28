/**
 * @jest-environment node
 */

import {
  hasQualitativeContent,
  isMetricsOnlyTrade,
  nullToEmpty
} from '../tradeModalHelpers'

describe('tradeModalHelpers', () => {
  describe('nullToEmpty()', () => {
    it('converte null e undefined em string vazia', () => {
      expect(nullToEmpty(null)).toBe('')
      expect(nullToEmpty(undefined)).toBe('')
    })

    it('preserva strings e coerção de outros tipos', () => {
      expect(nullToEmpty('setup')).toBe('setup')
      expect(nullToEmpty(0)).toBe('0')
    })
  })

  describe('hasQualitativeContent()', () => {
    it('false para trade vazio ou só quantitativo', () => {
      expect(hasQualitativeContent(null)).toBe(false)
      expect(
        hasQualitativeContent({
          ativo: 'WINFUT',
          setup: null,
          contexto: null,
          execucao: '',
          aprendizado: undefined
        })
      ).toBe(false)
    })

    it('true quando há setup ou narrativa', () => {
      expect(hasQualitativeContent({ setup: 'Pullback' })).toBe(true)
      expect(hasQualitativeContent({ contexto: 'Tendência de alta' })).toBe(true)
    })
  })

  describe('isMetricsOnlyTrade()', () => {
    it('true sem imagem e sem qualitativos', () => {
      expect(
        isMetricsOnlyTrade({
          has_image: false,
          setup: null,
          contexto: null,
          execucao: null,
          aprendizado: null
        })
      ).toBe(true)
    })

    it('false com imagem ou com diário', () => {
      expect(isMetricsOnlyTrade({ has_image: true })).toBe(false)
      expect(isMetricsOnlyTrade({ has_image: false, setup: 'ORB' })).toBe(false)
    })
  })
})
