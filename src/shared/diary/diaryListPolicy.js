/** Trades visíveis na primeira renderização do Diário. */
export const DIARY_LIST_INITIAL_LIMIT = 50

/** Incremento ao clicar em "Carregar mais". */
export const DIARY_LIST_LOAD_MORE_STEP = 50

/**
 * Limita grupos por data mantendo ordem e cabeçalhos intactos.
 * @param {Array<{ trades: object[] }>} tradeGroups
 * @param {number} limit
 */
export function sliceTradeGroups(tradeGroups, limit) {
  if (!Array.isArray(tradeGroups) || limit <= 0) {
    return { groups: [], shownCount: 0, totalCount: 0, hasMore: false }
  }

  let totalCount = 0
  for (const group of tradeGroups) {
    totalCount += group?.trades?.length ?? 0
  }

  if (totalCount <= limit) {
    return { groups: tradeGroups, shownCount: totalCount, totalCount, hasMore: false }
  }

  let remaining = limit
  const groups = []

  for (const group of tradeGroups) {
    if (remaining <= 0) break

    const trades = group?.trades ?? []
    if (trades.length <= remaining) {
      groups.push(group)
      remaining -= trades.length
    } else {
      groups.push({ ...group, trades: trades.slice(0, remaining) })
      remaining = 0
    }
  }

  return {
    groups,
    shownCount: limit,
    totalCount,
    hasMore: true
  }
}
