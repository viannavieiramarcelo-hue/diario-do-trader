/**
 * @jest-environment jsdom
 */

import { getSetting, setSetting } from '../../services/settingsClient'
import {
  BEHAVIORAL_SIGNAL_KEYS,
  getMissingBehavioralFields,
  hasBehavioralSignal,
  hasPlanSignal,
  hasRichDiaryContent,
  hasSetupSignal,
  isTradeClosedForCategorization,
  isCategorizeHintDismissed,
  dismissCategorizeHintForDays,
  CATEGORIZE_HINT_DISMISS_KEY
} from '../behavioralCategorization'

const completeSignal = {
  setup: 'Pullback',
  contexto_mercado: 'Tendência Alta',
  estado_emocional: 'Calmo',
  seguiu_plano: 1
}

describe('behavioralCategorization', () => {
  describe('hasSetupSignal()', () => {
    it('rejeita vazio e «Sem Setup»', () => {
      expect(hasSetupSignal(null)).toBe(false)
      expect(hasSetupSignal('')).toBe(false)
      expect(hasSetupSignal('Sem Setup')).toBe(false)
      expect(hasSetupSignal('sem setup')).toBe(false)
    })

    it('aceita setup real', () => {
      expect(hasSetupSignal('ORB')).toBe(true)
      expect(hasSetupSignal('  Pullback  ')).toBe(true)
    })
  })

  describe('hasPlanSignal()', () => {
    it('aceita Sim e Não', () => {
      expect(hasPlanSignal(1)).toBe(true)
      expect(hasPlanSignal(0)).toBe(true)
      expect(hasPlanSignal(true)).toBe(true)
      expect(hasPlanSignal(false)).toBe(true)
    })

    it('rejeita ausência', () => {
      expect(hasPlanSignal(null)).toBe(false)
      expect(hasPlanSignal(undefined)).toBe(false)
      expect(hasPlanSignal('')).toBe(false)
    })
  })

  describe('getMissingBehavioralFields()', () => {
    it('lista os 4 campos do sinal quando vazios', () => {
      const missing = getMissingBehavioralFields({
        setup: '',
        contexto_mercado: '',
        estado_emocional: null,
        seguiu_plano: null
      })
      expect(missing.map((m) => m.key)).toEqual([...BEHAVIORAL_SIGNAL_KEYS])
    })

    it('trata «Sem Setup» como pendente', () => {
      const missing = getMissingBehavioralFields({
        ...completeSignal,
        setup: 'Sem Setup'
      })
      expect(missing.map((m) => m.key)).toEqual(['setup'])
    })

    it('não marca seguiu_plano=0 como pendente', () => {
      const missing = getMissingBehavioralFields({
        ...completeSignal,
        seguiu_plano: 0
      })
      expect(missing).toHaveLength(0)
    })

    it('retorna vazio quando o sinal comportamental está completo', () => {
      expect(getMissingBehavioralFields(completeSignal)).toHaveLength(0)
    })

    it('retorna todos os campos quando form é null', () => {
      expect(getMissingBehavioralFields(null).map((m) => m.key)).toEqual([
        ...BEHAVIORAL_SIGNAL_KEYS
      ])
    })
  })

  describe('hasBehavioralSignal()', () => {
    it('true só com os 4 campos do caminho rápido', () => {
      expect(hasBehavioralSignal(completeSignal)).toBe(true)
      expect(
        hasBehavioralSignal({
          setup: 'ORB',
          contexto_mercado: 'Lateral',
          estado_emocional: 'Ansioso'
        })
      ).toBe(false)
    })
  })

  describe('hasRichDiaryContent()', () => {
    it('false sem textos nem imagem', () => {
      expect(hasRichDiaryContent(completeSignal)).toBe(false)
      expect(hasRichDiaryContent(null)).toBe(false)
    })

    it('true com narrativa, texto ou imagem', () => {
      expect(hasRichDiaryContent({ narrativa_bruta: 'Dia difícil' })).toBe(true)
      expect(hasRichDiaryContent({ aprendizado: 'Esperar confirmação' })).toBe(true)
      expect(hasRichDiaryContent({ has_image: true })).toBe(true)
      expect(hasRichDiaryContent({ path_imagem: 'user/trade.png' })).toBe(true)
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
      getSetting.mockReset()
      setSetting.mockReset()
    })

    it('isCategorizeHintDismissed retorna false sem valor persistido', async () => {
      getSetting.mockResolvedValue({ success: true, data: null })
      await expect(isCategorizeHintDismissed()).resolves.toBe(false)
    })

    it('isCategorizeHintDismissed retorna true quando dismiss_until está no futuro', async () => {
      const future = new Date()
      future.setDate(future.getDate() + 3)
      getSetting.mockResolvedValue({ success: true, data: future.toISOString() })
      await expect(isCategorizeHintDismissed()).resolves.toBe(true)
      expect(getSetting).toHaveBeenCalledWith(CATEGORIZE_HINT_DISMISS_KEY)
    })

    it('dismissCategorizeHintForDays persiste ISO no futuro', async () => {
      setSetting.mockResolvedValue({ success: true })
      await dismissCategorizeHintForDays(7)
      expect(setSetting).toHaveBeenCalledWith(
        CATEGORIZE_HINT_DISMISS_KEY,
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
      )
    })

    it('isCategorizeHintDismissed retorna false se getSetting falhar', async () => {
      getSetting.mockRejectedValue(new Error('offline'))
      await expect(isCategorizeHintDismissed()).resolves.toBe(false)
    })

    it('dismissCategorizeHintForDays engole erro de persistência', async () => {
      setSetting.mockRejectedValue(new Error('offline'))
      await expect(dismissCategorizeHintForDays(7)).resolves.toBeUndefined()
    })
  })
})
