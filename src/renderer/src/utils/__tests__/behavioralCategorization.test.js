/* eslint-env jest */
/**
 * @jest-environment jsdom
 */

jest.mock('../../services/apiClient', () => ({
  api: {
    settings: {
      get: jest.fn(),
      set: jest.fn()
    }
  }
}))

import { api } from '../../services/apiClient'
import {
  getMissingBehavioralFields,
  isTradeClosedForCategorization,
  isCategorizeHintDismissed,
  dismissCategorizeHintForDays,
  CATEGORIZE_HINT_DISMISS_KEY
} from '../behavioralCategorization'

describe('behavioralCategorization', () => {
  describe('getMissingBehavioralFields()', () => {
    it('lista campos vazios', () => {
      const missing = getMissingBehavioralFields({
        contexto_mercado: '',
        estado_emocional: 'Calmo',
        nota_execucao: null
      })
      expect(missing.map((m) => m.key)).toEqual(['contexto_mercado', 'nota_execucao'])
    })

    it('aceita nota_execucao numérica', () => {
      const missing = getMissingBehavioralFields({
        contexto_mercado: 'Tendência',
        estado_emocional: 'Calmo',
        nota_execucao: 3
      })
      expect(missing).toHaveLength(0)
    })
  })

  describe('isTradeClosedForCategorization()', () => {
    it('true com preço de saída', () => {
      expect(isTradeClosedForCategorization({ preco_saida: 100.5 })).toBe(true)
    })

    it('false sem saída', () => {
      expect(isTradeClosedForCategorization({ preco_saida: null })).toBe(false)
      expect(isTradeClosedForCategorization({ preco_saida: '' })).toBe(false)
    })
  })

  describe('preferências de lembrete', () => {
    beforeEach(() => {
      api.settings.get.mockReset()
      api.settings.set.mockReset()
    })

    it('isCategorizeHintDismissed retorna false sem valor persistido', async () => {
      api.settings.get.mockResolvedValue({ data: null })
      await expect(isCategorizeHintDismissed()).resolves.toBe(false)
    })

    it('isCategorizeHintDismissed retorna true quando dismiss_until está no futuro', async () => {
      const future = new Date()
      future.setDate(future.getDate() + 3)
      api.settings.get.mockResolvedValue({ data: future.toISOString() })
      await expect(isCategorizeHintDismissed()).resolves.toBe(true)
      expect(api.settings.get).toHaveBeenCalledWith(CATEGORIZE_HINT_DISMISS_KEY)
    })

    it('dismissCategorizeHintForDays persiste ISO no futuro', async () => {
      api.settings.set.mockResolvedValue({})
      await dismissCategorizeHintForDays(7)
      expect(api.settings.set).toHaveBeenCalledWith(
        CATEGORIZE_HINT_DISMISS_KEY,
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
      )
    })
  })
})
