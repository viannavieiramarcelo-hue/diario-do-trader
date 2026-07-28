import { calculateTradeResult } from './math'
import { getMissingBehavioralFields } from './behavioralCategorization'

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

/** Nome canônico do setup para filtros e agrupamentos. */
export const normalizeSetupName = (setup) => {
  const trimmed = (setup || '').trim()
  return trimmed || 'Sem Setup'
}

/**
 * Filtra trade por ativo (match exato, usado pelo dropdown do Diário).
 * @param {object} trade
 * @param {string} assetFilter
 */
export const matchAssetFilter = (trade, assetFilter) => {
  if (!assetFilter || assetFilter.trim() === '') return true
  return (trade.ativo || '').toLowerCase() === assetFilter.trim().toLowerCase()
}

/**
 * Filtra trade por setup (match exato, usado pelo dropdown do Diário).
 * @param {object} trade
 * @param {string} setupFilter
 */
export const matchSetupFilter = (trade, setupFilter) => {
  if (!setupFilter || setupFilter.trim() === '') return true
  return normalizeSetupName(trade.setup).toLowerCase() === setupFilter.trim().toLowerCase()
}

/**
 * Trade sem setup ou sem dimensões comportamentais (contexto/emoção).
 * Usado pelo filtro do Diário / deep-link da Performance — não implica erro.
 * @param {object} trade
 * @returns {boolean}
 */
export const isTradeIncomplete = (trade) => {
  const setup = (trade.setup || '').trim()
  const hasSetup = setup && setup.toLowerCase() !== 'sem setup'
  if (!hasSetup) return true
  return getMissingBehavioralFields(trade).length > 0
}

/**
 * Filtra por direção (long = Compra, short = Venda).
 * @param {object} trade
 * @param {'all'|'long'|'short'} directionFilter
 */
export const matchDirectionFilter = (trade, directionFilter) => {
  if (!directionFilter || directionFilter === 'all') return true
  if (directionFilter === 'long') return trade.tipo_operacao === 'Compra'
  if (directionFilter === 'short') return trade.tipo_operacao === 'Venda'
  return true
}

/**
 * @param {object} trade
 * @param {boolean} incompleteOnly
 */
export const matchIncompleteFilter = (trade, incompleteOnly) => {
  if (!incompleteOnly) return true
  return isTradeIncomplete(trade)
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
 * @param {string} [filters.search] - Legado (Performance); equivale a asset se asset ausente
 * @param {string} [filters.asset] - Ativo selecionado no dropdown
 * @param {string} [filters.setup] - Setup selecionado no dropdown
 * @param {object} filters.date - Configuração de data
 * @returns {boolean}
 */
export const applyAllFilters = (trade, filters) => {
  const asset =
    filters.asset !== undefined && filters.asset !== null ? filters.asset : filters.search || ''
  const setup = filters.setup || ''

  const matchStatus = matchStatusFilter(trade, filters.status)
  const matchAsset = matchAssetFilter(trade, asset)
  const matchSetup = matchSetupFilter(trade, setup)
  const matchDate = matchDateFilter(trade, filters.date)
  const matchDirection = matchDirectionFilter(trade, filters.direction)
  const matchIncomplete = matchIncompleteFilter(trade, filters.incompleteOnly)

  return matchStatus && matchAsset && matchSetup && matchDate && matchDirection && matchIncomplete
}
