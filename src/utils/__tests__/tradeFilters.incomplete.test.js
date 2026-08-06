/**
 * @jest-environment node
 */

import { isTradeIncomplete, matchIncompleteFilter } from '../tradeFilters'

const complete = {
  setup: 'Pullback',
  contexto_mercado: 'Tendência Alta',
  estado_emocional: 'Calmo',
  seguiu_plano: 1
}

describe('isTradeIncomplete (sinal comportamental)', () => {
  it('false quando o sinal comportamental está completo', () => {
    expect(isTradeIncomplete(complete)).toBe(false)
  })

  it('true sem setup, mesmo com emoção/contexto/plano', () => {
    expect(
      isTradeIncomplete({
        ...complete,
        setup: 'Sem Setup'
      })
    ).toBe(true)
  })

  it('true sem seguiu_plano (agora faz parte do sinal)', () => {
    expect(
      isTradeIncomplete({
        setup: 'ORB',
        contexto_mercado: 'Lateral',
        estado_emocional: 'Calmo',
        seguiu_plano: null
      })
    ).toBe(true)
  })

  it('false com seguiu_plano=0 (Não é valor válido)', () => {
    expect(
      isTradeIncomplete({
        ...complete,
        seguiu_plano: 0
      })
    ).toBe(false)
  })

  it('matchIncompleteFilter respeita incompleteOnly', () => {
    expect(matchIncompleteFilter(complete, false)).toBe(true)
    expect(matchIncompleteFilter(complete, true)).toBe(false)
    expect(matchIncompleteFilter({ ...complete, setup: '' }, true)).toBe(true)
  })
})
