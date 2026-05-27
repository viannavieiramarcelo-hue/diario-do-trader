import { useState, useEffect, useMemo, useCallback } from 'react'

import {
  calculateTradeResult,
  calculateMaxDrawdown,
  calculateWinRate
} from '../utils/math/index'

const DEFAULT_FILTERS = {
  search: '',
  date: { range: 'all', start: null, end: null }
}

/**
 * Filtros, janelas e comparativo de período da StatsPage.
 */
export function useStatsPageFilters(trades = []) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [compareToPrevious, setCompareToPrevious] = useState(false)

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

  const periodDeltas = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now)
    startOfToday.setHours(0, 0, 0, 0)
    const startOfTomorrow = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000)
    const ms = (days) => days * 24 * 60 * 60 * 1000

    const start7d = new Date(startOfToday.getTime() - ms(6))
    const start30d = new Date(startOfToday.getTime() - ms(29))
    const startYesterday = new Date(startOfToday.getTime() - ms(1))
    const startPrev7d = new Date(start7d.getTime() - ms(7))
    const startPrev30d = new Date(start30d.getTime() - ms(30))

    const buckets = {
      today: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
      d7: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 },
      d30: { pnl: 0, trades: 0, prevPnl: 0, prevTrades: 0 }
    }

    const dailyPnl = new Array(30).fill(0)

    for (const trade of tradesFilteredByAsset) {
      const dt = (trade.datetime_entrada || '').replace(' ', 'T')
      if (!dt) continue
      const tradeDate = new Date(dt)
      if (isNaN(tradeDate.getTime())) continue
      const res = calculateTradeResult(trade)
      if (!res.isFechado) continue
      const liquido = res.liquido

      if (tradeDate >= startOfToday && tradeDate < startOfTomorrow) {
        buckets.today.pnl += liquido
        buckets.today.trades += 1
      }
      if (tradeDate >= start7d) {
        buckets.d7.pnl += liquido
        buckets.d7.trades += 1
      }
      if (tradeDate >= start30d) {
        buckets.d30.pnl += liquido
        buckets.d30.trades += 1
      }

      if (tradeDate >= startYesterday && tradeDate < startOfToday) {
        buckets.today.prevPnl += liquido
        buckets.today.prevTrades += 1
      }
      if (tradeDate >= startPrev7d && tradeDate < start7d) {
        buckets.d7.prevPnl += liquido
        buckets.d7.prevTrades += 1
      }
      if (tradeDate >= startPrev30d && tradeDate < start30d) {
        buckets.d30.prevPnl += liquido
        buckets.d30.prevTrades += 1
      }

      const dayDiff = Math.floor((startOfToday.getTime() - tradeDate.getTime()) / ms(1))
      if (dayDiff >= 0 && dayDiff < 30) {
        const sparkIdx = 29 - dayDiff
        dailyPnl[sparkIdx] += liquido
      } else if (dayDiff < 0 && tradeDate < startOfTomorrow) {
        dailyPnl[29] += liquido
      }
    }

    const sparkline = []
    let running = 0
    for (let i = 0; i < 30; i++) {
      running += dailyPnl[i]
      sparkline.push(running)
    }

    return { ...buckets, sparkline }
  }, [tradesFilteredByAsset])

  const previousStats = useMemo(() => {
    if (!compareToPrevious) return null
    if (!Array.isArray(tradesFilteredByAsset) || tradesFilteredByAsset.length === 0) return null

    const range = filters.date?.range
    const start = filters.date?.start
    const end = filters.date?.end

    const now = new Date()
    let prevFrom
    let prevTo

    if (range === 'today') {
      const from = new Date(now)
      from.setHours(0, 0, 0, 0)
      const to = new Date(from.getTime() + 24 * 60 * 60 * 1000)
      const duration = to.getTime() - from.getTime()
      if (duration <= 0) return null
      prevFrom = new Date(from.getTime() - duration)
      prevTo = new Date(from.getTime())
    } else if (range === 'week') {
      const today = new Date(now)
      today.setHours(0, 0, 0, 0)
      const dow = today.getDay()
      const from = new Date(today.getTime() - dow * 24 * 60 * 60 * 1000)
      const to = new Date(today.getTime() + 24 * 60 * 60 * 1000)
      const duration = to.getTime() - from.getTime()
      if (duration <= 0) return null
      prevFrom = new Date(from.getTime() - duration)
      prevTo = new Date(from.getTime())
    } else if (range === 'month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      monthStart.setHours(0, 0, 0, 0)
      const elapsed = now.getTime() - monthStart.getTime()
      if (elapsed <= 0) return null
      prevFrom = new Date(monthStart.getTime() - elapsed)
      prevTo = monthStart
    } else if (range === 'custom' && start && end) {
      const from = new Date(`${start}T00:00:00`)
      const to = new Date(`${end}T23:59:59`)
      if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null
      const duration = to.getTime() - from.getTime()
      if (duration <= 0) return null
      prevFrom = new Date(from.getTime() - duration)
      prevTo = new Date(from.getTime())
    } else {
      return null
    }

    const prevTrades = []
    for (const trade of tradesFilteredByAsset) {
      const dt = (trade.datetime_entrada || '').replace(' ', 'T')
      if (!dt) continue
      const d = new Date(dt)
      if (Number.isNaN(d.getTime())) continue
      if (d >= prevFrom && d < prevTo) {
        prevTrades.push(trade)
      }
    }

    if (prevTrades.length === 0) {
      return {
        totalTrades: 0,
        netResult: 0,
        winRate: { percentage: 0, wins: 0, losses: 0 },
        maxDrawdown: { percentage: 0, value: 0 },
        rangeLabel: `${prevFrom.toLocaleDateString('pt-BR')}–${prevTo.toLocaleDateString('pt-BR')}`,
        isEmpty: true
      }
    }

    let netResult = 0
    for (const t of prevTrades) {
      const r = calculateTradeResult(t)
      if (r.isFechado) netResult += r.liquido
    }

    return {
      totalTrades: prevTrades.length,
      netResult,
      winRate: calculateWinRate(prevTrades),
      maxDrawdown: calculateMaxDrawdown(prevTrades),
      rangeLabel: `${prevFrom.toLocaleDateString('pt-BR')}–${prevTo.toLocaleDateString('pt-BR')}`,
      isEmpty: false
    }
  }, [compareToPrevious, filters.date, tradesFilteredByAsset])

  const compareSupported = useMemo(() => {
    const range = filters.date?.range
    if (range === 'today' || range === 'week' || range === 'month') return true
    if (range === 'custom' && filters.date?.start && filters.date?.end) return true
    return false
  }, [filters.date])

  useEffect(() => {
    if (!compareSupported && compareToPrevious) {
      setCompareToPrevious(false)
    }
  }, [compareSupported, compareToPrevious])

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
    periodDeltas,
    previousStats,
    compareToPrevious,
    setCompareToPrevious,
    compareSupported,
    availableAssets
  }
}
