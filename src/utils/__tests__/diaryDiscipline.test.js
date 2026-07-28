/**
 * @jest-environment node
 */

import {
  computeTradeDiscipline,
  computeAverageDiscipline,
  disciplineTone,
  getTradeRiskReward
} from '../diaryDiscipline'

// Trade "completo": venda de WINFUT com stop, alvo e narrativa.
const fullTrade = {
  ativo: 'WINFUT',
  tipo_operacao: 'Venda',
  preco_entrada: 130000,
  preco_saida: 129500,
  preco_stop: 130250,
  preco_alvo: 129000,
  qtd_contratos: 1,
  valor_tick: 0.2,
  custo_operacional: 0,
  irrf_descontado: 0,
  setup: 'H2',
  contexto: 'Tendência de baixa forte',
  seguiu_plano: 1,
  has_image: false
}

// Trade só quantitativo (import CSV): sem stop, sem narrativa, sem setup.
const csvTrade = {
  ativo: 'WDOFUT',
  tipo_operacao: 'Compra',
  preco_entrada: 5400,
  preco_saida: 5395,
  qtd_contratos: 1,
  valor_tick: 10,
  custo_operacional: 0,
  irrf_descontado: 0,
  has_image: false
}

describe('diaryDiscipline', () => {
  describe('computeTradeDiscipline()', () => {
    it('retorna score null para trades só quantitativos (CSV)', () => {
      expect(computeTradeDiscipline(csvTrade)).toEqual({
        score: null,
        evaluated: false,
        checks: []
      })
      expect(computeTradeDiscipline(null).score).toBeNull()
    })

    it('pontua 100 quando plano seguido, risco definido e trade revisado', () => {
      const { score, evaluated, checks } = computeTradeDiscipline(fullTrade)
      // Vencedor: check "stop respeitado" não é avaliável (só em perdas)
      expect(checks.map((c) => c.id)).toEqual(['plano', 'risco', 'revisao'])
      expect(score).toBe(100)
      expect(evaluated).toBe(true)
    })

    it('penaliza quem não seguiu o plano', () => {
      const { score } = computeTradeDiscipline({ ...fullTrade, seguiu_plano: 0 })
      // 40 de 80 pontos perdidos (plano 40, risco 20 ok, revisão 20 ok)
      expect(score).toBe(50)
    })

    it('avalia stop respeitado apenas em perdas e tolera slippage de 10%', () => {
      const loser = {
        ...fullTrade,
        preco_saida: 130250 // saiu exatamente no stop → R = −1
      }
      const resLoser = computeTradeDiscipline(loser)
      const stopCheck = resLoser.checks.find((c) => c.id === 'stop')
      expect(stopCheck).toBeDefined()
      expect(stopCheck.ok).toBe(true)

      const violated = {
        ...fullTrade,
        preco_saida: 130500 // dobro do risco → R = −2 (estourou o stop)
      }
      const resViolated = computeTradeDiscipline(violated)
      expect(resViolated.checks.find((c) => c.id === 'stop').ok).toBe(false)
      expect(resViolated.score).toBeLessThan(resLoser.score)
    })

    it('não exige seguiu_plano quando não informado (item sai do checklist)', () => {
      const { checks } = computeTradeDiscipline({ ...fullTrade, seguiu_plano: null })
      expect(checks.find((c) => c.id === 'plano')).toBeUndefined()
    })
  })

  describe('computeAverageDiscipline()', () => {
    it('ignora trades não avaliáveis na média e reporta cobertura', () => {
      const result = computeAverageDiscipline([fullTrade, csvTrade])
      expect(result.score).toBe(100)
      expect(result.evaluated).toBe(1)
      expect(result.total).toBe(2)
    })

    it('retorna null sem trades avaliáveis', () => {
      expect(computeAverageDiscipline([csvTrade]).score).toBeNull()
      expect(computeAverageDiscipline([]).score).toBeNull()
    })
  })

  describe('disciplineTone()', () => {
    it('classifica faixas de score', () => {
      expect(disciplineTone(null)).toBe('none')
      expect(disciplineTone(90)).toBe('high')
      expect(disciplineTone(65)).toBe('mid')
      expect(disciplineTone(30)).toBe('low')
    })
  })

  describe('getTradeRiskReward()', () => {
    it('separa planejado e realizado no trade fechado com stop e alvo', () => {
      const rr = getTradeRiskReward(fullTrade)
      // alvo 1000 pts / risco 250 pts = 1:4
      expect(rr.planned).toEqual({ value: 4, label: '1:4.0' })
      // 500 pts a favor / 250 pts de risco = +2R
      expect(rr.realized.value).toBe(2)
      expect(rr.realized.label).toBe('+2.0 R')
      expect(rr.violated).toBe(false)
    })

    it('trade aberto tem apenas o planejado', () => {
      const rr = getTradeRiskReward({ ...fullTrade, preco_saida: null })
      expect(rr.planned.label).toBe('1:4.0')
      expect(rr.realized).toBeNull()
      expect(rr.violated).toBe(false)
    })

    it('marca violado quando a perda estoura o stop além da tolerância', () => {
      // saiu no dobro do risco → R = −2
      const rr = getTradeRiskReward({ ...fullTrade, preco_saida: 130500 })
      expect(rr.realized.value).toBe(-2)
      expect(rr.realized.label).toBe('−2.0 R')
      expect(rr.violated).toBe(true)
    })

    it('retorna vazio sem stop/alvo (registro CSV)', () => {
      expect(getTradeRiskReward(csvTrade)).toEqual({
        planned: null,
        realized: null,
        violated: false
      })
    })
  })
})
