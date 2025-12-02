import { calculateTradeResult } from './math'

/**
 * Determina o status de um trade (gain, loss, open)
 * @param {object} trade - Objeto do trade
 * @returns {string} - 'gain', 'loss' ou 'open'
 */
export const getTradeStatus = (trade) => {
  if (!trade.preco_saida) return 'open'
  const { liquido } = calculateTradeResult(trade)
  return liquido >= 0 ? 'gain' : 'loss'
}

/**
 * Filtra trade por status (todos/gain/loss/open)
 * @param {object} trade - Objeto do trade
 * @param {string} statusFilter - Filtro de status ('all', 'gain', 'loss', 'open')
 * @returns {boolean}
 */
export const matchStatusFilter = (trade, statusFilter) => {
  if (statusFilter === 'all') return true
  return getTradeStatus(trade) === statusFilter
}

/**
 * Filtra trade por texto de busca (ticker ou setup)
 * @param {object} trade - Objeto do trade
 * @param {string} searchText - Texto de busca
 * @returns {boolean}
 */
export const matchSearchFilter = (trade, searchText) => {
  if (!searchText || searchText.trim() === '') return true

  const searchLower = searchText.toLowerCase()
  const ticker = (trade.ativo || '').toLowerCase()
  const setup = (trade.setup || '').toLowerCase()

  return ticker.includes(searchLower) || setup.includes(searchLower)
}

/**
 * Filtra trade por intervalo de datas
 * @param {object} trade - Objeto do trade
 * @param {object} dateFilter - Objeto com configuração de data
 * @param {string} dateFilter.range - 'all', 'today', 'week', 'month', 'custom'
 * @param {string} dateFilter.start - Data inicial (YYYY-MM-DD) para range 'custom'
 * @param {string} dateFilter.end - Data final (YYYY-MM-DD) para range 'custom'
 * @returns {boolean}
 */
export const matchDateFilter = (trade, dateFilter) => {
  const { range, start, end } = dateFilter

  if (range === 'all') return true

  if (!trade.datetime_entrada) return false

  // Converte formato do banco 'YYYY-MM-DD HH:mm:ss' para ISO 'YYYY-MM-DDTHH:mm:ss'
  const dateTimeStr = trade.datetime_entrada.replace(' ', 'T')
  const tradeDate = new Date(dateTimeStr)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (range === 'today') {
    const tradeDateOnly = new Date(tradeDate)
    tradeDateOnly.setHours(0, 0, 0, 0)
    return tradeDateOnly.getTime() === today.getTime()
  }

  if (range === 'week') {
    // Início da semana atual (domingo)
    const startOfWeek = new Date(today)
    const dayOfWeek = startOfWeek.getDay() // 0 = domingo, 1 = segunda, etc
    startOfWeek.setDate(startOfWeek.getDate() - dayOfWeek)
    startOfWeek.setHours(0, 0, 0, 0)

    // Fim da semana atual (sábado)
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)

    return tradeDate >= startOfWeek && tradeDate <= endOfWeek
  }

  if (range === 'month') {
    return (
      tradeDate.getMonth() === today.getMonth() && tradeDate.getFullYear() === today.getFullYear()
    )
  }

  if (range === 'custom') {
    let validStart = true
    let validEnd = true

    if (start) {
      const startDate = new Date(start + 'T00:00:00')
      validStart = tradeDate >= startDate
    }

    if (end) {
      const endDate = new Date(end + 'T23:59:59')
      validEnd = tradeDate <= endDate
    }

    return validStart && validEnd
  }

  return true
}

/**
 * Aplica todos os filtros em um trade
 * @param {object} trade - Objeto do trade
 * @param {object} filters - Objeto com todos os filtros
 * @param {string} filters.status - Filtro de status
 * @param {string} filters.search - Texto de busca
 * @param {object} filters.date - Configuração de data
 * @returns {boolean}
 */
export const applyAllFilters = (trade, filters) => {
  const matchStatus = matchStatusFilter(trade, filters.status)
  const matchSearch = matchSearchFilter(trade, filters.search)
  const matchDate = matchDateFilter(trade, filters.date)

  return matchStatus && matchSearch && matchDate
}
