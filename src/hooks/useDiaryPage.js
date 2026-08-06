import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useToast } from '../components/Toast'
import { useTrades } from './useTrades'
import {
  isTradeDetailLoaded,
  TRADE_DETAIL_EXTRA_FIELDS
} from '@shared/trade/tradeColumns.js'
import { useDayDebriefMap } from './useDayDebriefMap'
import { usePregaoFiscalMap } from './usePregaoFiscalMap'
import { applyAllFilters, normalizeSetupName } from '../utils/tradeFilters'
import { toLocalDateKey } from '../utils/date'
import { DIARY_DEFAULT_FILTERS } from '../pages/diary/constants'
import {
  DIARY_LIST_INITIAL_LIMIT,
  DIARY_LIST_LOAD_MORE_STEP,
  sliceTradeGroups
} from '@shared/diary/diaryListPolicy.js'

/**
 * Estado, filtros e ações do Diário (DiaryPage).
 */
export function useDiaryPage() {
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const statsNavAppliedRef = useRef(false)
  const {
    trades,
    isLoading,
    error,
    refreshTrades,
    deleteTrade,
    deleteTrades,
    toggleFavorite,
    loadTradeDetail
  } = useTrades()
  const [activeModal, setActiveModal] = useState(null)
  const [selectedTrade, setSelectedTrade] = useState(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [isEditingFromDetail, setIsEditingFromDetail] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [filters, setFilters] = useState(DIARY_DEFAULT_FILTERS)
  const [filterPresetVersion, setFilterPresetVersion] = useState(0)
  const [filterPreset, setFilterPreset] = useState(null)
  const [visibleTradeLimit, setVisibleTradeLimit] = useState(DIARY_LIST_INITIAL_LIMIT)
  const [isSelectionMode, setIsSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [isBulkDeleting, setIsBulkDeleting] = useState(false)
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)
  const { pregaoFiscalByDate, handlePregaoFiscalUpdated } = usePregaoFiscalMap(trades, {
    refreshTrades
  })
  const { dayDebriefByDate, handleDayDebriefUpdated } = useDayDebriefMap(trades)

  const handleOpenImport = useCallback(() => {
    setIsImportOpen(true)
  }, [])

  const handleFilterChange = useCallback((barFilters) => {
    setFilters((prev) => ({
      ...prev,
      asset: barFilters.asset,
      setup: barFilters.setup,
      status: barFilters.status,
      date: barFilters.date,
      onlyFavorites: barFilters.onlyFavorites
    }))
  }, [])

  const handleClearFilters = useCallback(() => {
    setFilters(DIARY_DEFAULT_FILTERS)
    setFilterPreset({})
    setFilterPresetVersion((v) => v + 1)
    setVisibleTradeLimit(DIARY_LIST_INITIAL_LIMIT)
  }, [])

  useEffect(() => {
    const state = location.state
    if (!state?.fromStatsPage) {
      statsNavAppliedRef.current = false
      return
    }
    if (statsNavAppliedRef.current) return
    statsNavAppliedRef.current = true

    const next = { ...DIARY_DEFAULT_FILTERS }
    const toastParts = []

    if (state.filterSetup) {
      next.setup = state.filterSetup
      toastParts.push(`setup “${state.filterSetup}”`)
    }
    if (state.filterDirection === 'long') {
      next.direction = 'long'
      toastParts.push('compras')
    } else if (state.filterDirection === 'short') {
      next.direction = 'short'
      toastParts.push('vendas')
    }
    if (state.focusOnIncomplete) {
      next.incompleteOnly = true
      toastParts.push('trades sem categorização')
    }

    setFilters(next)
    setFilterPreset({
      selectedSetup: next.setup || undefined,
      status: next.status,
      date: next.date,
      onlyFavorites: next.onlyFavorites
    })
    setFilterPresetVersion((v) => v + 1)
    setVisibleTradeLimit(DIARY_LIST_INITIAL_LIMIT)

    if (toastParts.length > 0) {
      toast.info(`Filtro da Performance: ${toastParts.join(' · ')}`, 4500)
    }

    navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate, toast])

  const filteredTrades = useMemo(() => {
    let result = trades.filter((trade) => applyAllFilters(trade, filters))

    if (filters.onlyFavorites) {
      result = result.filter((t) => t.is_favorite)
    }

    return result
  }, [trades, filters])

  useEffect(() => {
    setVisibleTradeLimit(DIARY_LIST_INITIAL_LIMIT)
  }, [filters])

  // Mantém a seleção coerente com a lista filtrada (trades ocultos saem da seleção).
  useEffect(() => {
    if (!isSelectionMode) return
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev
      const visible = new Set(filteredTrades.map((t) => t.id))
      const next = new Set([...prev].filter((id) => visible.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [filteredTrades, isSelectionMode])

  const filtersActive = useMemo(
    () =>
      Boolean(
        filters.asset ||
        filters.setup ||
        filters.status !== 'all' ||
        filters.date.range !== 'all' ||
        filters.date.start ||
        filters.date.end ||
        filters.onlyFavorites ||
        filters.direction !== 'all' ||
        filters.incompleteOnly
      ),
    [filters]
  )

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

  const availableSetups = useMemo(() => {
    const setupCounts = {}
    trades.forEach((trade) => {
      const name = normalizeSetupName(trade.setup)
      setupCounts[name] = (setupCounts[name] || 0) + 1
    })
    return Object.entries(setupCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [trades])

  useEffect(() => {
    if (!selectedTrade?.id) return

    const updated = trades.find((t) => t.id === selectedTrade.id)
    if (!updated) return

    setSelectedTrade((prev) => {
      if (!prev || prev.id !== updated.id) return prev
      if (isTradeDetailLoaded(prev)) {
        // Lista omite campos pesados (atlas_analysis, narrativa_bruta). Não apagar
        // o que já foi carregado no detalhe quando o sync traz só o shape da lista.
        const merged = { ...prev, ...updated, _detailLoaded: true }
        for (const field of TRADE_DETAIL_EXTRA_FIELDS) {
          if (!(field in updated) || updated[field] === undefined) {
            merged[field] = prev[field]
          }
        }
        return merged
      }
      return updated
    })
  }, [trades, selectedTrade?.id])

  const fetchTradeDetailIfNeeded = useCallback(
    async (trade) => {
      if (!trade?.id || isTradeDetailLoaded(trade)) {
        return trade
      }

      setIsDetailLoading(true)
      try {
        const res = await loadTradeDetail(trade.id)
        if (res.success && res.data) {
          setSelectedTrade(res.data)
          return res.data
        }

        toast.error(res.message || 'Erro ao carregar detalhes da operação.')
        return trade
      } finally {
        setIsDetailLoading(false)
      }
    },
    [loadTradeDetail, toast]
  )

  const openDetails = useCallback(
    (trade) => {
      setSelectedTrade(trade)
      setActiveModal('detail')
      void fetchTradeDetailIfNeeded(trade)
    },
    [fetchTradeDetailIfNeeded]
  )

  const openNewForm = useCallback(() => {
    setSelectedTrade(null)
    setActiveModal('form')
  }, [])

  const openEditForm = useCallback(
    async (trade) => {
      const fullTrade = await fetchTradeDetailIfNeeded(trade)
      setSelectedTrade(fullTrade)
      setIsEditingFromDetail(true)
      setActiveModal('form')
    },
    [fetchTradeDetailIfNeeded]
  )

  const closeAll = useCallback(() => {
    setActiveModal(null)
    setSelectedTrade(null)
    setIsEditingFromDetail(false)
  }, [])

  const onSaved = useCallback(() => {
    closeAll()
  }, [closeAll])

  const onEditSaved = useCallback((savedTrade) => {
    setIsEditingFromDetail(false)
    // Usa o trade retornado pelo save (dados frescos do banco). Buscar na lista
    // `trades` aqui era propenso a stale closure: o callback capturado antes do
    // save via setTimeout enxergava a lista antiga e reexibia dados desatualizados.
    if (savedTrade?.id) {
      setSelectedTrade(savedTrade)
    }
    setActiveModal('detail')
  }, [])

  const handleCloseForm = useCallback(() => {
    if (isEditingFromDetail) {
      setIsEditingFromDetail(false)
      setActiveModal('detail')
    } else {
      closeAll()
    }
  }, [isEditingFromDetail, closeAll])

  const handleDelete = useCallback(
    async (id) => {
      const res = await deleteTrade(id)
      if (res.success) {
        onSaved()
        toast.success('Trade excluído com sucesso!')
      } else {
        toast.error(`Erro ao excluir: ${res.message}`, 6000)
      }
    },
    [deleteTrade, onSaved, toast]
  )

  const handleToggleFavorite = useCallback(
    async (id, isFavorite) => {
      const res = await toggleFavorite(id, isFavorite)
      if (!res.success) {
        toast.error(res.message || 'Erro ao atualizar favorito')
      }
    },
    [toggleFavorite, toast]
  )

  // ===== Seleção múltipla / exclusão em lote =====

  const enterSelectionMode = useCallback(() => {
    setIsSelectionMode(true)
    setSelectedIds(new Set())
  }, [])

  const exitSelectionMode = useCallback(() => {
    setIsSelectionMode(false)
    setSelectedIds(new Set())
    setBulkConfirmOpen(false)
  }, [])

  const toggleTradeSelection = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const allFilteredSelected = useMemo(
    () => filteredTrades.length > 0 && filteredTrades.every((t) => selectedIds.has(t.id)),
    [filteredTrades, selectedIds]
  )

  const toggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      const allIds = filteredTrades.map((t) => t.id)
      const allSelected = allIds.length > 0 && allIds.every((id) => prev.has(id))
      return allSelected ? new Set() : new Set(allIds)
    })
  }, [filteredTrades])

  const requestBulkDelete = useCallback(() => {
    if (selectedIds.size === 0) return
    setBulkConfirmOpen(true)
  }, [selectedIds])

  const cancelBulkDelete = useCallback(() => {
    setBulkConfirmOpen(false)
  }, [])

  const confirmBulkDelete = useCallback(async () => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return

    setIsBulkDeleting(true)
    try {
      const res = await deleteTrades(ids)
      if (res.success) {
        const deletedCount = res.data?.deletedIds?.length ?? ids.length
        toast.success(
          deletedCount === 1
            ? 'Trade excluído com sucesso!'
            : `${deletedCount} trades excluídos com sucesso!`
        )
        exitSelectionMode()
      } else {
        toast.error(`Erro ao excluir: ${res.message}`, 6000)
        setBulkConfirmOpen(false)
      }
    } finally {
      setIsBulkDeleting(false)
    }
  }, [selectedIds, deleteTrades, toast, exitSelectionMode])

  const formatHeaderDate = useCallback((isoString) => {
    if (!isoString) return 'Data Desconhecida'
    const date = new Date(isoString)
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
  }, [])

  const tradeGroups = useMemo(() => {
    if (filteredTrades.length === 0) return []
    const groups = []
    let current = null
    for (const trade of filteredTrades) {
      const label = formatHeaderDate(trade.datetime_entrada)
      if (!current || current.dateLabel !== label) {
        current = {
          dateLabel: label,
          dateKey: toLocalDateKey(trade.datetime_entrada),
          trades: [trade]
        }
        groups.push(current)
      } else {
        current.trades.push(trade)
      }
    }
    return groups
  }, [filteredTrades, formatHeaderDate])

  const diaryListSlice = useMemo(
    () => sliceTradeGroups(tradeGroups, visibleTradeLimit),
    [tradeGroups, visibleTradeLimit]
  )

  const loadMoreDiaryTrades = useCallback(() => {
    setVisibleTradeLimit((prev) => prev + DIARY_LIST_LOAD_MORE_STEP)
  }, [])

  const diaryHeaderDateLine = useMemo(() => {
    const raw = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
    if (!raw) return ''
    return raw.charAt(0).toLocaleUpperCase('pt-BR') + raw.slice(1).toLocaleLowerCase('pt-BR')
  }, [])

  const newTradeButtonTitle = isLoading
    ? 'Carregando trades…'
    : error
      ? 'Diário indisponível — use Tentar novamente na área abaixo'
      : 'Abrir formulário de novo trade'

  const handleImported = useCallback(() => {
    void refreshTrades({ notifyOnError: true, showLoading: false })
  }, [refreshTrades])

  return {
    trades,
    isLoading,
    error,
    refreshTrades,
    activeModal,
    selectedTrade,
    isDetailLoading,
    isEditingFromDetail,
    isImportOpen,
    setIsImportOpen,
    filters,
    filterPresetVersion,
    filterPreset,
    pregaoFiscalByDate,
    handlePregaoFiscalUpdated,
    dayDebriefByDate,
    handleDayDebriefUpdated,
    handleOpenImport,
    handleFilterChange,
    handleClearFilters,
    filteredTrades,
    filtersActive,
    availableAssets,
    availableSetups,
    openDetails,
    openNewForm,
    openEditForm,
    closeAll,
    onSaved,
    onEditSaved,
    handleCloseForm,
    handleDelete,
    handleToggleFavorite,
    isSelectionMode,
    selectedIds,
    selectedCount: selectedIds.size,
    allFilteredSelected,
    isBulkDeleting,
    bulkConfirmOpen,
    enterSelectionMode,
    exitSelectionMode,
    toggleTradeSelection,
    toggleSelectAll,
    requestBulkDelete,
    cancelBulkDelete,
    confirmBulkDelete,
    tradeGroups,
    visibleTradeGroups: diaryListSlice.groups,
    hasMoreDiaryTrades: diaryListSlice.hasMore,
    shownDiaryTradeCount: diaryListSlice.shownCount,
    totalDiaryTradeCount: diaryListSlice.totalCount,
    loadMoreDiaryTrades,
    diaryHeaderDateLine,
    newTradeButtonTitle,
    handleImported
  }
}
