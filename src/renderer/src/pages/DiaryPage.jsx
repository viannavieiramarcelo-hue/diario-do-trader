import { useState, useEffect, useCallback, useMemo, useRef, Suspense, lazy, Fragment } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import TradeCard from '../components/TradeCard'
import TradeCardSkeleton from '../components/TradeCardSkeleton'
import FilterBar from '../components/FilterBar'
import DataFetchError from '../components/DataFetchError'
import { applyAllFilters, logger, normalizeSetupName } from '../utils'
import { formatDaySummaryLabel, summarizeTradesForDay } from '../utils/diaryDaySummary'
import { toLocalDateKey } from '../utils/date'
import DayIrrfChip from '../components/DayIrrfChip'
import { useToast } from '../components/Toast'
import { useTrades } from '../hooks/useTrades'
import { api } from '../services/apiClient'
import './DiaryPage.css'

const DEFAULT_FILTERS = {
  asset: '',
  setup: '',
  status: 'all',
  date: {
    range: 'all',
    start: null,
    end: null
  },
  onlyFavorites: false,
  direction: 'all',
  incompleteOnly: false
}

const TradeModal = lazy(() => import('../components/TradeModal'))
const TradeDetailModal = lazy(() => import('../components/TradeDetailModal'))
const ImportProfitCsvModal = lazy(() => import('../components/ImportProfitCsvModal'))

import TradeDetailLoader from '../components/TradeDetailLoader'
function ModalLoader() {
  return (
    <div className="modal-overlay modal-loader-overlay">
      <div className="modal-loader-content">
        <div className="spinner modal-loader-spinner" />
        <p className="modal-loader-text">Carregando...</p>
      </div>
    </div>
  )
}

function DiaryPage() {
  const toast = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const statsNavAppliedRef = useRef(false)
  const { trades, isLoading, error, refreshTrades, patchTrade } = useTrades()
  const [activeModal, setActiveModal] = useState(null)
  const [selectedTrade, setSelectedTrade] = useState(null)
  const [isEditingFromDetail, setIsEditingFromDetail] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [filterPresetVersion, setFilterPresetVersion] = useState(0)
  const [filterPreset, setFilterPreset] = useState(null)
  const [pregaoFiscalByDate, setPregaoFiscalByDate] = useState({})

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
    setFilters(DEFAULT_FILTERS)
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

    const next = { ...DEFAULT_FILTERS }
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

  // Computar lista filtrada de trades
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

  // Calcular lista de ativos disponíveis com contagem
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

  // Sincroniza selectedTrade com trades atualizados após edição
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
    void refreshTrades({ notifyOnError: true, showLoading: false })
  }, [closeAll, refreshTrades])

  const onEditSaved = useCallback(async () => {
    const editedId = selectedTrade?.id
    setIsEditingFromDetail(false)
    const list = await refreshTrades({ notifyOnError: true, showLoading: false })
    if (editedId && Array.isArray(list)) {
      const fresh = list.find((t) => t.id === editedId)
      if (fresh) setSelectedTrade(fresh)
    }
    setActiveModal('detail')
  }, [refreshTrades, selectedTrade?.id])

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
      try {
        const res = await api.deleteTrade(id)
        if (res.success) {
          onSaved()
          toast.success('Trade excluído com sucesso!')
        } else {
          toast.error('Erro ao excluir: ' + res.message, 6000)
        }
      } catch {
        toast.error('Erro crítico ao tentar excluir.', 6000)
      }
    },
    [onSaved, toast]
  )

  const handleToggleFavorite = useCallback(
    async (id, isFavorite) => {
      try {
        const res = await api.toggleFavorite(id, isFavorite)
        if (res.success) {
          patchTrade(id, { is_favorite: isFavorite })
        }
      } catch (err) {
        logger.error('Erro ao favoritar trade:', err)
        toast.error('Erro ao atualizar favorito')
      }
    },
    [patchTrade, toast]
  )

  const formatHeaderDate = useCallback((isoString) => {
    if (!isoString) return 'Data Desconhecida'
    const date = new Date(isoString)
    // Avoids timezone shift if date is saved weirdly, but since it's local time it's fine.
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
  }, [])

  /**
   * Agrupa trades filtrados por data de entrada preservando a ordem original.
   * Substitui o `lastDate` mutável durante render (anti-padrão) por uma estrutura
   * imutável `[{ dateLabel, trades }]` que também alimenta o contador visível no
   * separador.
   */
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

  const loadPregaoFiscal = useCallback(async () => {
    try {
      const res = await api.pregaoFiscal.getAll()
      if (!res?.success || !Array.isArray(res.data)) return
      const map = {}
      for (const row of res.data) {
        if (row?.date_key) map[row.date_key] = row
      }
      setPregaoFiscalByDate(map)
    } catch (err) {
      logger.warn('DiaryPage: falha ao carregar pregao fiscal', err)
    }
  }, [])

  useEffect(() => {
    if (!trades.length) {
      setPregaoFiscalByDate({})
      return
    }
    void loadPregaoFiscal()
  }, [trades, loadPregaoFiscal])

  const handlePregaoFiscalUpdated = useCallback(
    async (saved) => {
      if (saved?.dateKey) {
        setPregaoFiscalByDate((prev) => ({
          ...prev,
          [saved.dateKey]: {
            date_key: saved.dateKey,
            irrf_retido: saved.irrfRetido,
            liquido_fiscal_dia: saved.liquidoFiscalDia,
            irrf_manual_override: saved.isManual ? 1 : 0
          }
        }))
      }
      await loadPregaoFiscal()
      await refreshTrades({ notifyOnError: true, showLoading: false })
    },
    [loadPregaoFiscal, refreshTrades]
  )

  return (
    <div className="app-container">
      <header className="app-header app-header--diary">
        <div className="diary-header-title-block">
          <h1>Diário do Trader</h1>
          <p className="diary-header-subtitle">{diaryHeaderDateLine}</p>
        </div>
        <div className="diary-header-center">
          <FilterBar
            onFilterChange={handleFilterChange}
            availableAssets={availableAssets}
            availableSetups={availableSetups}
            filteredCount={filteredTrades.length}
            totalTradeCount={trades.length}
            filtersActive={filtersActive}
            loading={isLoading}
            filterPresetVersion={filterPresetVersion}
            filterPreset={filterPreset}
          />
        </div>
        <div className="diary-header-actions">
          <button
            type="button"
            onClick={() => setIsImportOpen(true)}
            className="diary-import-csv"
            title="Importar trades de relatório CSV do Profit Pro"
            aria-label="Importar trades do Profit Pro via arquivo CSV"
            disabled={isLoading}
          >
            <svg
              className="diary-import-csv__icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="diary-import-csv__label">Importar Profit</span>
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="diary-new-trade"
            title={newTradeButtonTitle}
            aria-label="Registrar novo trade no diário"
            disabled={isLoading}
          >
            <svg
              className="diary-new-trade__icon"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2.25"
                strokeLinecap="round"
              />
            </svg>
            <span className="diary-new-trade__label">Novo Trade</span>
          </button>
        </div>
      </header>

      <main className="diary-main">
        {isLoading && (
          <div className="trade-list">
            {[1, 2, 3, 4, 5].map((i) => (
              <TradeCardSkeleton key={i} />
            ))}
          </div>
        )}
        {!isLoading && error && (
          <DataFetchError
            title="Não foi possível carregar o diário"
            message={error}
            onRetry={() => void refreshTrades({ notifyOnError: true, showLoading: true })}
          />
        )}

        {!isLoading && !error && trades.length === 0 && (
          <div className="empty-state-container">
            <p className="empty-state-title">Comece pelo primeiro trade</p>
            <p className="empty-state-body">
              O diário é a fonte da verdade: ativo, direção, risco em R e resultado líquido
              alimentam a Performance e o IRPF.
            </p>
            <p className="empty-state-subtext">
              Registre manualmente ou importe do Profit para começar a revisar com dados reais.
            </p>
            <button
              type="button"
              className="diary-empty-cta"
              onClick={openNewForm}
              disabled={isLoading}
            >
              + Novo Trade
            </button>
          </div>
        )}

        {!isLoading && !error && trades.length > 0 && filteredTrades.length === 0 && (
          <div className="empty-filtered-container">
            <p className="empty-state-title">Nenhum trade corresponde aos filtros</p>
            <p className="empty-state-body">
              Ajuste o ativo, o setup, o período ou desative &quot;Somente favoritos&quot; para voltar
              a ver a lista completa.
            </p>
            <button
              type="button"
              className="diary-empty-cta diary-empty-cta--secondary"
              onClick={handleClearFilters}
            >
              Limpar filtros
            </button>
          </div>
        )}

        {!isLoading && !error && trades.length > 0 && filteredTrades.length > 0 && (
          <div className="trade-list">
            {tradeGroups.map((group) => {
              const count = group.trades.length
              const countLabel = `${count} ${count === 1 ? 'trade' : 'trades'}`
              const daySummary = formatDaySummaryLabel(group.trades)
              const { totalLiquido, closed } = summarizeTradesForDay(group.trades)
              const summaryTone =
                closed > 0 ? (totalLiquido >= 0 ? 'gain' : 'loss') : 'neutral'
              const separatorAria = daySummary
                ? `${group.dateLabel}, ${countLabel}, ${daySummary}`
                : `${group.dateLabel}, ${countLabel}`
              return (
                <Fragment key={group.dateLabel}>
                  <div className="date-separator" aria-label={separatorAria}>
                    <span className="date-separator-icon" aria-hidden="true">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </span>
                    <span className="date-separator-text">{group.dateLabel}</span>
                    <span className="date-separator-count" aria-hidden="true">
                      {countLabel}
                    </span>
                    {daySummary ? (
                      <span
                        className={`date-separator-summary date-separator-summary--${summaryTone}`}
                        aria-hidden="true"
                      >
                        {daySummary}
                      </span>
                    ) : null}
                    <div className="date-separator-line" />
                    {group.dateKey ? (
                      <DayIrrfChip
                        trades={group.trades}
                        dateKey={group.dateKey}
                        pregaoRow={pregaoFiscalByDate[group.dateKey]}
                        onUpdated={handlePregaoFiscalUpdated}
                      />
                    ) : null}
                  </div>
                  {group.trades.map((trade) => (
                    <TradeCard
                      key={trade.id}
                      trade={trade}
                      onOpen={openDetails}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </Fragment>
              )
            })}
          </div>
        )}
      </main>

      {activeModal === 'form' && (
        <Suspense fallback={<ModalLoader />}>
          <TradeModal
            isOpen={true}
            onClose={handleCloseForm}
            onTradeSaved={isEditingFromDetail ? onEditSaved : onSaved}
            editData={selectedTrade}
          />
        </Suspense>
      )}

      {activeModal === 'detail' && selectedTrade && (
        <Suspense fallback={<TradeDetailLoader />}>
          <TradeDetailModal
            isOpen={true}
            onClose={closeAll}
            trade={selectedTrade}
            onEdit={openEditForm}
            onDelete={handleDelete}
          />
        </Suspense>
      )}

      {isImportOpen && (
        <Suspense fallback={<ModalLoader />}>
          <ImportProfitCsvModal
            isOpen={true}
            onClose={() => setIsImportOpen(false)}
            onImported={handleImported}
          />
        </Suspense>
      )}
    </div>
  )
}

export default DiaryPage
