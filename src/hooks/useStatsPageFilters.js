import { useState, useMemo, useCallback } from 'react'

const DEFAULT_FILTERS = {
  search: '',
  date: { range: 'all', start: null, end: null }
}

/**
 * Filtros e janelas da StatsPage.
 */
export function useStatsPageFilters(trades = []) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)

  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters)
  }, [])

  const tradesFilteredByAsset = useMemo(() => {
    if (!filters.search) return trades
    const searchLower = filters.search.toLowerCase()
    return trades.filter((trade) => trade.ativo?.toLowerCase().includes(searchLower))
  }, [trades, filters.search])

  const dateFilterKey = JSON.stringify(filters.date)
  const memoizedDateFilter = useMemo(
    () => filters.date,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dateFilterKey]
  )

  const statsWindowLabel = useMemo(() => {
    const { range, start, end } = filters.date || {}
    let base
    switch (range) {
      case 'today':
        base = 'Janela: hoje (data de entrada).'
        break
      case 'week':
        base = 'Janela: semana corrente (domingo até hoje, data de entrada).'
        break
      case 'month':
        base = 'Janela: mês corrente (data de entrada).'
        break
      case 'custom':
        if (start && end) base = `Janela: de ${start} até ${end} (data de entrada).`
        else if (start) base = `Janela: a partir de ${start} (data de entrada).`
        else if (end) base = `Janela: até ${end} (data de entrada).`
        else
          base =
            'Janela: intervalo personalizado incompleto — todo o histórico no recorte de ativo.'
        break
      default:
        base = 'Janela: todo o histórico (data de entrada, com filtros aplicados).'
    }
    const suffix =
      filters.search && String(filters.search).trim()
        ? ` Ativo filtrado: ${String(filters.search).trim()}.`
        : ''
    return base + suffix
  }, [filters.date, filters.search])

  const statsWindowShortLabel = useMemo(() => {
    const { range, start, end } = filters.date || {}
    const fmt = (iso) => {
      if (!iso) return ''
      const [y, m, d] = String(iso).split('-')
      return d && m && y ? `${d}/${m}` : iso
    }
    switch (range) {
      case 'today':
        return 'Hoje'
      case 'week':
        return 'Esta semana'
      case 'month':
        return 'Este mês'
      case 'custom':
        if (start && end) return `${fmt(start)}–${fmt(end)}`
        if (start) return `A partir de ${fmt(start)}`
        if (end) return `Até ${fmt(end)}`
        return 'Período custom'
      default:
        return 'Todo o histórico'
    }
  }, [filters.date])

  const isFiltered =
    (filters.date && filters.date.range && filters.date.range !== 'all') ||
    Boolean(filters.search && String(filters.search).trim())

  const availableAssets = useMemo(() => {
    const assetCounts = {}
    trades.forEach((trade) => {
      if (trade.ativo) {
        assetCounts[trade.ativo] = (assetCounts[trade.ativo] || 0) + 1
      }
    })
    return Object.entries(assetCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [trades])

  return {
    filters,
    handleFilterChange,
    tradesFilteredByAsset,
    memoizedDateFilter,
    statsWindowLabel,
    statsWindowShortLabel,
    isFiltered,
    availableAssets
  }
}
