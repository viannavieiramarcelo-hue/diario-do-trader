import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useToast } from '../components/Toast'
import { useTrades } from './useTrades'
import { usePlan } from './usePlan'
import { usePregaoFiscalMap } from './usePregaoFiscalMap'
import { applyAllFilters, normalizeSetupName } from '../utils/tradeFilters'
import { toLocalDateKey } from '../utils/date'
import { FEATURE_KEYS, getPlanFeatureLockMessage } from '@shared/plans/planCatalog.js'
import { DIARY_DEFAULT_FILTERS } from '../pages/diary/constants'

/**
 * Estado, filtros e ações do Diário (DiaryPage).
 */
export function useDiaryPage() {
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const statsNavAppliedRef = useRef(false)
  const { trades, isLoading, error, refreshTrades, deleteTrade, toggleFavorite } = useTrades()
  const [activeModal, setActiveModal] = useState(null)
  const [selectedTrade, setSelectedTrade] = useState(null)
  const [isEditingFromDetail, setIsEditingFromDetail] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [filters, setFilters] = useState(DIARY_DEFAULT_FILTERS)
  const [filterPresetVersion, setFilterPresetVersion] = useState(0)
  const [filterPreset, setFilterPreset] = useState(null)
  const { pregaoFiscalByDate, handlePregaoFiscalUpdated } = usePregaoFiscalMap(trades, {
    refreshTrades
  })
  const { hasFeature, planId } = usePlan()

  const handleOpenImport = useCallback(() => {
    if (!hasFeature(FEATURE_KEYS.IMPORT_PROFIT_CSV)) {
      toast.warning(getPlanFeatureLockMessage(planId, FEATURE_KEYS.IMPORT_PROFIT_CSV))
      return
    }
    setIsImportOpen(true)
  }, [hasFeature, planId, toast])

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
      toastParts.push('categorização incompleta')
    }

    setFilters(next)
    setFilterPreset({
      selectedSetup: next.setup || undefined,
      status: next.status,
      date: next.date,
      onlyFavorites: next.onlyFavorites
    })
    setFilterPresetVersion((v) => v + 1)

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
    if (selectedTrade && trades.length > 0) {
      const updatedTrade = trades.find((t) => t.id === selectedTrade.id)
      if (updatedTrade) {
        const hasChanges = JSON.stringify(updatedTrade) !== JSON.stringify(selectedTrade)
        if (hasChanges) {
          setSelectedTrade(updatedTrade)
        }
      }
    }
  }, [trades, selectedTrade])

  const openDetails = useCallback((trade) => {
    setSelectedTrade(trade)
    setActiveModal('detail')
  }, [])

  const openNewForm = useCallback(() => {
    setSelectedTrade(null)
    setActiveModal('form')
  }, [])

  const openEditForm = useCallback((trade) => {
    setSelectedTrade(trade)
    setIsEditingFromDetail(true)
    setActiveModal('form')
  }, [])

  const closeAll = useCallback(() => {
    setActiveModal(null)
    setSelectedTrade(null)
    setIsEditingFromDetail(false)
  }, [])

  const onSaved = useCallback(() => {
    closeAll()
  }, [closeAll])

  const onEditSaved = useCallback(() => {
    const editedId = selectedTrade?.id
    setIsEditingFromDetail(false)
    if (editedId) {
      const fresh = trades.find((t) => t.id === editedId)
      if (fresh) setSelectedTrade(fresh)
    }
    setActiveModal('detail')
  }, [trades, selectedTrade?.id])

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
    isEditingFromDetail,
    isImportOpen,
    setIsImportOpen,
    filters,
    filterPresetVersion,
    filterPreset,
    pregaoFiscalByDate,
    handlePregaoFiscalUpdated,
    hasFeature,
    planId,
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
    tradeGroups,
    diaryHeaderDateLine,
    newTradeButtonTitle,
    handleImported
  }
}
