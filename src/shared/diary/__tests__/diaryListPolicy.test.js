import {
  DIARY_LIST_INITIAL_LIMIT,
  DIARY_LIST_LOAD_MORE_STEP,
  sliceTradeGroups
} from '../diaryListPolicy.js'

describe('diaryListPolicy', () => {
  const groups = [
    { dateLabel: '01 jan', dateKey: '2026-01-01', trades: [{ id: '1' }, { id: '2' }] },
    { dateLabel: '02 jan', dateKey: '2026-01-02', trades: [{ id: '3' }, { id: '4' }, { id: '5' }] }
  ]

  it('exporta limites de paginação', () => {
    expect(DIARY_LIST_INITIAL_LIMIT).toBe(50)
    expect(DIARY_LIST_LOAD_MORE_STEP).toBe(50)
  })

  it('retorna todos os grupos quando abaixo do limite', () => {
    const result = sliceTradeGroups(groups, 10)
    expect(result.groups).toHaveLength(2)
    expect(result.shownCount).toBe(5)
    expect(result.hasMore).toBe(false)
  })

  it('corta no meio de um grupo por data preservando ordem', () => {
    const result = sliceTradeGroups(groups, 3)
    expect(result.groups).toHaveLength(2)
    expect(result.groups[0].trades).toHaveLength(2)
    expect(result.groups[1].trades).toHaveLength(1)
    expect(result.shownCount).toBe(3)
    expect(result.totalCount).toBe(5)
    expect(result.hasMore).toBe(true)
  })
})
