/**
 * Filtra trades pela janela de datas (datetime_entrada).
 */

export function filterTradesByDate(trades = [], dateFilter) {
  if (!dateFilter) return trades

  const { range, start, end } = dateFilter

  return trades.filter((trade) => {
    const dateTimeStr = (trade.datetime_entrada || '').replace(' ', 'T')
    if (!dateTimeStr) return true

    const tradeDate = new Date(dateTimeStr)
    if (isNaN(tradeDate.getTime())) return true

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    switch (range) {
      case 'today': {
        const tradeDateOnly = new Date(tradeDate)
        tradeDateOnly.setHours(0, 0, 0, 0)
        return tradeDateOnly.getTime() === today.getTime()
      }

      case 'week': {
        const startOfWeek = new Date(today)
        const dayOfWeek = today.getDay()
        startOfWeek.setDate(today.getDate() - dayOfWeek)
        startOfWeek.setHours(0, 0, 0, 0)
        return tradeDate >= startOfWeek
      }

      case 'month': {
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
        startOfMonth.setHours(0, 0, 0, 0)
        return tradeDate >= startOfMonth
      }

      case 'custom': {
        if (start && end) {
          const startDate = new Date(start)
          const endDate = new Date(end)
          endDate.setHours(23, 59, 59, 999)
          return tradeDate >= startDate && tradeDate <= endDate
        }
        if (start) {
          return tradeDate >= new Date(start)
        }
        if (end) {
          const endDate = new Date(end)
          endDate.setHours(23, 59, 59, 999)
          return tradeDate <= endDate
        }
        return true
      }

      default:
        return true
    }
  })
}
