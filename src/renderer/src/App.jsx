import React, { useState, useEffect } from 'react'
import TradeModal from './components/TradeModal'
import TradeCard from './components/TradeCard'
import TradeDetailModal from './components/TradeDetailModal'

function App() {
  // "ACTIVE_MODAL" controla quem está na tela. Só um pode vencer.
  // null = Nenhum (Lista)
  // 'form' = Cadastro/Edição
  // 'detail' = Detalhes
  const [activeModal, setActiveModal] = useState(null)
  
  const [trades, setTrades] = useState([]) 
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTrade, setSelectedTrade] = useState(null) // Dados do trade focado

  const fetchTrades = async () => {
    try {
      setIsLoading(true)
      const res = await window.api.getTrades()
      if (res.success) setTrades(res.data)
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false) 
    }
  }

  useEffect(() => { fetchTrades() }, [])
  
  // FLUXO DE NAVEGAÇÃO

  // 1. Lista -> Detalhes
  const openDetails = (trade) => {
    setSelectedTrade(trade)
    setActiveModal('detail')
  }

  // 2. Lista -> Novo Form
  const openNewForm = () => {
    setSelectedTrade(null) // Garante que é novo
    setActiveModal('form')
  }

  // 3. Detalhes -> Editar Form
  const openEditForm = (trade) => {
    setSelectedTrade(trade) // Mantém os dados para edição
    setActiveModal('form')  // Troca a tela (Detalhes fecha automaticamente)
  }

  // 4. Fechar tudo
  const closeAll = () => {
    setActiveModal(null)
    setSelectedTrade(null)
  }

  // 5. Salvou -> Recarrega e Fecha
  const onSaved = () => {
    closeAll()
    fetchTrades()
  }

  const handleDelete = async (id) => {
    const res = await window.api.deleteTrade(id)
    if (res.success) onSaved()
    else alert(res.message)
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Diário do Trader</h1>
        <button onClick={openNewForm}>NOVO TRADE</button>
      </header>

      <main>
        {isLoading && <p>Carregando...</p>}
        {!isLoading && trades.length === 0 && <p>Nenhum registro.</p>}
        
        <div className="trade-list">
          {trades.map((trade) => (
            <div key={trade.id} onClick={() => openDetails(trade)}>
              <TradeCard trade={trade} />
            </div>
          ))}
        </div>
      </main>

      {/* RENDERIZAÇÃO EXCLUSIVA: Impossível ter conflito de z-index */}
      
      {activeModal === 'form' && (
        <TradeModal 
          isOpen={true} 
          onClose={closeAll}
          onTradeSaved={onSaved}
          editData={selectedTrade} 
        />
      )}

      {activeModal === 'detail' && selectedTrade && (
        <TradeDetailModal 
          isOpen={true}
          onClose={closeAll}
          trade={selectedTrade}
          onEdit={openEditForm}
          onDelete={handleDelete}
        />
      )}
    </div>
  )
}

export default App