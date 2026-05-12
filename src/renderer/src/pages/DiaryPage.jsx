import { useState, useEffect, useCallback, useMemo, Suspense, lazy } from 'react'
import TradeCard from '../components/TradeCard'
import TradeCardSkeleton from '../components/TradeCardSkeleton'
import FilterBar from '../components/FilterBar'
import { applyAllFilters, logger } from '../utils'
import { useToast } from '../components/Toast'
import './DiaryPage.css'

const TradeModal = lazy(() => import('../components/TradeModal'))
const TradeDetailModal = lazy(() => import('../components/TradeDetailModal'))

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
  const [activeModal, setActiveModal] = useState(null)
  const [trades, setTrades] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedTrade, setSelectedTrade] = useState(null)
  const [isEditingFromDetail, setIsEditingFromDetail] = useState(false)

  // Estado de filtros
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    date: {
      range: 'all',
      start: null,
      end: null
    },
    onlyFavorites: false
  })

  // Callback para atualizar filtros
  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters)
  }, [])

  // Computar lista filtrada de trades
  const filteredTrades = useMemo(() => {
    let result = trades.filter((trade) => applyAllFilters(trade, filters))

    if (filters.onlyFavorites) {
      result = result.filter((t) => t.is_favorite)
    }

    return result
  }, [trades, filters])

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

  const fetchTrades = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const res = await window.api.getTrades()
      if (res.success) {
        setTrades(res.data)
      } else {
        throw new Error(res.message)
      }
    } catch (err) {
      logger.error('Erro ao buscar trades:', err)
      toast.error('Erro ao carregar operações')
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    fetchTrades()
  }, [fetchTrades])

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
    fetchTrades()
  }, [closeAll, fetchTrades])

  const onEditSaved = useCallback(async () => {
    setIsEditingFromDetail(false)
    await fetchTrades()
    setActiveModal('detail')
  }, [fetchTrades])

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
        const res = await window.api.deleteTrade(id)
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
        const res = await window.api.toggleFavorite(id, isFavorite)
        if (res.success) {
          setTrades((prev) =>
            prev.map((t) => (t.id === id ? { ...t, is_favorite: isFavorite } : t))
          )
        }
      } catch (err) {
        console.error('Erro ao favoritar trade:', err)
        toast.error('Erro ao atualizar favorito')
      }
    },
    [toast]
  )

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Diário do Trader</h1>
        <FilterBar onFilterChange={handleFilterChange} availableAssets={availableAssets} />
        <button onClick={openNewForm} className="btn-new-trade" title="Novo Trade">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
      </header>

      <main>
        {isLoading && (
          <div className="trade-list">
            {[1, 2, 3, 4, 5].map((i) => (
              <TradeCardSkeleton key={i} />
            ))}
          </div>
        )}
        {error && <p className="error-msg error-message">{error}</p>}

        {!isLoading && !error && trades.length === 0 && (
          <div className="empty-state-container">
            <p>Nenhum registro encontrado.</p>
            <p className="empty-state-subtext">Clique em &quot;Novo Trade&quot; para começar.</p>
          </div>
        )}

        {!isLoading && !error && trades.length > 0 && filteredTrades.length === 0 && (
          <div className="empty-filtered-container">
            <p>Nenhum trade encontrado com os filtros aplicados.</p>
            <p className="empty-state-subtext">Tente ajustar os filtros.</p>
          </div>
        )}

        <div className="trade-list">
          {filteredTrades.map((trade) => (
            <div key={trade.id} onClick={() => openDetails(trade)}>
              <TradeCard trade={trade} onToggleFavorite={handleToggleFavorite} />
            </div>
          ))}
        </div>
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
    </div>
  )
}

export default DiaryPage
