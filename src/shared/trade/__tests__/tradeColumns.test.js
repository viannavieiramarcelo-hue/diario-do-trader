import {
  TRADE_DETAIL_EXTRA_FIELDS,
  TRADE_DETAIL_SELECT,
  TRADE_LIST_SELECT,
  isTradeDetailLoaded,
  markTradeDetailLoaded
} from '../tradeColumns.js'

describe('tradeColumns', () => {
  it('lista não inclui campos pesados de detalhe', () => {
    for (const field of TRADE_DETAIL_EXTRA_FIELDS) {
      expect(TRADE_LIST_SELECT).not.toContain(field)
      expect(TRADE_DETAIL_SELECT).toContain(field)
    }
  })

  it('isTradeDetailLoaded usa flag _detailLoaded', () => {
    expect(isTradeDetailLoaded({ id: '1' })).toBe(false)
    expect(isTradeDetailLoaded(markTradeDetailLoaded({ id: '1' }))).toBe(true)
  })
})
