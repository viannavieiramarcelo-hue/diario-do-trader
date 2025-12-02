import { useState, useEffect, useCallback, useMemo, Suspense, lazy } from 'react'
import TradeCard from '../components/TradeCard'
import TradeCardSkeleton from '../components/TradeCardSkeleton'
import FilterBar from '../components/FilterBar'
import { applyAllFilters, logger } from '../utils'
import { useToast } from '../components/Toast'

const TradeModal = lazy(() => import('../components/TradeModal'))
const TradeDetailModal = lazy(() => import('../components/TradeDetailModal'))

function ModalLoader() {
  return (
    <div
      className="modal-overlay"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.7)'
      }}
    >
      <div
        style={{
          padding: '32px',
          background: 'var(--cor-fundo-modal)',
          borderRadius: 'var(--radius)',
          color: 'var(--cor-texto)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px'
        }}
      >
        <div
          className="spinner"
          style={{
            width: '40px',
            height: '40px',
            border: '4px solid var(--cor-borda)',
            borderTop: '4px solid var(--cor-primaria)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}
        />
        <p style={{ margin: 0, fontSize: '14px', color: 'var(--cor-texto-secundario)' }}>
          Carregando...
        </p>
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
    }
  })

  // Callback para atualizar filtros
  const handleFilterChange = useCallback((newFilters) => {
    setFilters(newFilters)
  }, [])

  // Computar lista filtrada de trades
  const filteredTrades = useMemo(() => {
    return trades.filter((trade) => applyAllFilters(trade, filters))
  }, [trades, filters])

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
  }, [])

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

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Diário do Trader</h1>
        <FilterBar onFilterChange={handleFilterChange} />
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
        {error && (
          <p className="error-msg" style={{ color: 'var(--cor-danger)' }}>
            {error}
          </p>
        )}

        {!isLoading && !error && trades.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--cor-cinza-medio)', marginTop: '40px' }}>
            <p>Nenhum registro encontrado.</p>
            <p style={{ fontSize: '0.9rem' }}>Clique em &quot;Novo Trade&quot; para começar.</p>
          </div>
        )}

        {!isLoading && !error && trades.length > 0 && filteredTrades.length === 0 && (
          <div style={{ textAlign: 'center', color: '#666', marginTop: '40px' }}>
            <p>Nenhum trade encontrado com os filtros aplicados.</p>
            <p style={{ fontSize: '0.9rem' }}>Tente ajustar os filtros.</p>
          </div>
        )}

        <div className="trade-list">
          {filteredTrades.map((trade) => (
            <div key={trade.id} onClick={() => openDetails(trade)}>
              <TradeCard trade={trade} />
            </div>
          ))}
        </div>
      </main>

      {activeModal === 'form' && (
        <Suspense fallback={<ModalLoader />}>
          <TradeModal
            isOpen={true}
            onClose={closeAll}
            onTradeSaved={isEditingFromDetail ? onEditSaved : onSaved}
            editData={selectedTrade}
          />
        </Suspense>
      )}

      {activeModal === 'detail' && selectedTrade && (
        <Suspense fallback={<ModalLoader />}>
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
