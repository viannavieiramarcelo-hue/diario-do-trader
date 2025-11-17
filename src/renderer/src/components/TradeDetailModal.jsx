// src/renderer/src/components/TradeDetailModal.jsx

import React, { useState, useEffect } from 'react'

// Helper de URL (Consistente com o resto do app)
const getMediaUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('data:')) return path;
  return `local-media://${path.replace(/\\/g, '/')}`;
}

// ... (Helpers de formatação iguais) ...
function formatarDataHora(dt) { return !dt ? '-' : new Date(dt.replace(' ', 'T')).toLocaleString('pt-BR') }
function formatarMoeda(val) { return val?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) || '-' }
function calcularDuracao(ent, sai) {
    if(!ent||!sai) return '-'; 
    const d = new Date(sai.replace(' ','T')) - new Date(ent.replace(' ','T')); 
    return d<0 ? '-' : `${Math.floor(d/3600000)}h ${Math.floor((d%3600000)/60000)}m`
}
function calcularRR(t) { 
    if(!t.preco_alvo || !t.preco_stop) return '-'; 
    const r = Math.abs(t.preco_entrada - t.preco_stop); 
    if(r===0) return '-';
    return `1:${(Math.abs(t.preco_alvo - t.preco_entrada)/r).toFixed(2)}`
}

export default function TradeDetailModal({ isOpen, onClose, trade, onEdit, onDelete }) {
  const [activeTab, setActiveTab] = useState('anotacoes')
  const [mediaIndex, setMediaIndex] = useState(0)
  const [mediaList, setMediaList] = useState([])

  useEffect(() => {
    if (!isOpen || !trade) {
      setMediaList([])
      return
    }

    const items = []
    
    // Imagem
    const imgSrc = getMediaUrl(trade.path_imagem)
    if (imgSrc) items.push({ type: 'image', src: imgSrc })
    
    // Vídeo
    const vidSrc = getMediaUrl(trade.path_video)
    if (vidSrc) items.push({ type: 'video', src: vidSrc })

    setMediaList(items)
    setMediaIndex(0)

  }, [isOpen, trade])

  if (!isOpen || !trade) return null
  
  const currentMedia = mediaList[mediaIndex]

  // ... (Cálculos de resultado iguais) ...
  const isFechado = !!trade.preco_saida
  let resPontos = 0, resBruto = 0, resLiquido = 0
  if (isFechado) {
      const mult = trade.tipo_operacao === 'Compra' ? 1 : -1
      resPontos = (trade.preco_saida - trade.preco_entrada) * mult
      resBruto = resPontos * trade.valor_tick * trade.qtd_contratos
      resLiquido = resBruto - (trade.custo_operacional||0) - (trade.irrf_descontado||0)
  }
  
  const statusTag = isFechado ? 'FECHADO' : 'ABERTO'
  const resultClass = resLiquido >= 0 ? 'tag-lucro' : 'tag-prejuizo'
  const opClass = trade.tipo_operacao === 'Compra' ? 'tag-compra' : 'tag-venda'
  const statusClass = isFechado ? 'tag-fechado' : 'tag-aberto'

  const handleDeleteClick = () => {
    if (window.confirm('Tem certeza?')) onDelete(trade.id)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content large" onClick={e => e.stopPropagation()}>
        
        <div className="detail-header">
          <div className="header-left-col">
            <h2>{trade.ativo} - {trade.setup || 'Sem Setup'}</h2>
          </div>
          <div className="header-right-col">
            <div className="summary-tags">
              <span className={`tag ${isFechado ? resultClass : ''}`}>{isFechado ? `LÍQ: ${formatarMoeda(resLiquido)}` : 'EM ANDAMENTO'}</span>
              <span className={`tag ${opClass}`}>{trade.tipo_operacao.toUpperCase()}</span>
              <span className={`tag ${statusClass}`}>{statusTag}</span>
            </div>
            <div className="detail-actions">
              <button className="icon-btn" onClick={() => onEdit(trade)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg></button>
              <button className="icon-btn delete" onClick={handleDeleteClick}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>
              <button className="icon-btn" onClick={onClose}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
            </div>
          </div>
        </div>

        <div className="detail-container">
          <div className="media-section">
            <div className="media-display">
              {!currentMedia ? <span style={{color:'#666'}}>Sem mídia</span> : 
               currentMedia.type === 'image' ? <img src={currentMedia.src} alt="Trade" /> :
               <video src={currentMedia.src} controls style={{width:'100%', height:'100%', objectFit:'contain'}} />
              }
            </div>
            {mediaList.length > 1 && (
              <div className="media-dots">
                {mediaList.map((_, idx) => (
                  <div key={idx} className={`dot ${mediaIndex === idx ? 'active' : ''}`} onClick={() => setMediaIndex(idx)}/>
                ))}
              </div>
            )}
          </div>

          <div className="info-section">
            <div className="tabs">
              <button className={`tab-btn ${activeTab === 'anotacoes' ? 'active' : ''}`} onClick={() => setActiveTab('anotacoes')}>Anotações</button>
              <button className={`tab-btn ${activeTab === 'detalhes' ? 'active' : ''}`} onClick={() => setActiveTab('detalhes')}>Detalhes</button>
            </div>

            <div className="tab-content">
              {activeTab === 'anotacoes' ? (
                 <>
                  <div className="text-block"><h4>Contexto</h4><p>{trade.contexto || '-'}</p></div>
                  <div className="text-block"><h4>Execução</h4><p>{trade.execucao || '-'}</p></div>
                  <div className="text-block"><h4>Aprendizado</h4><p>{trade.aprendizado || '-'}</p></div>
                </>
              ) : (
                <div className="details-grid-layout">
                  <div className="details-column">
                    <DetailGroup title="Classificação">
                       <DetailRow label="Categoria" value={trade.categoria} />
                       <DetailRow label="Tipo Ativo" value={trade.tipo_ativo} />
                       <DetailRow label="Tipo Ordem" value={trade.tipo_ordem} />
                       <DetailRow label="Tempo Gráfico" value={trade.tempo_grafico} />
                    </DetailGroup>
                    <DetailGroup title="Tempo">
                       <DetailRow label="Entrada" value={formatarDataHora(trade.datetime_entrada)} />
                       <DetailRow label="Saída" value={formatarDataHora(trade.datetime_saida)} />
                       <DetailRow label="Duração" value={calcularDuracao(trade.datetime_entrada, trade.datetime_saida)} />
                    </DetailGroup>
                  </div>
                  <div className="details-column">
                    <DetailGroup title="Preços">
                       <DetailRow label="Entrada" value={formatarMoeda(trade.preco_entrada)} />
                       <DetailRow label="Saída" value={formatarMoeda(trade.preco_saida)} />
                       <DetailRow label="Alvo" value={formatarMoeda(trade.preco_alvo)} />
                       <DetailRow label="Stop" value={formatarMoeda(trade.preco_stop)} />
                    </DetailGroup>
                    <DetailGroup title="Financeiro">
                       <DetailRow label="R:R" value={calcularRR(trade)} />
                       <DetailRow label="Resultado" value={formatarMoeda(resLiquido)} highlighted={true} />
                    </DetailGroup>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
// (Componentes DetailGroup e DetailRow iguais ao anterior)
function DetailGroup({ title, children }) { return <div className="detail-group"><h4>{title}</h4><div className="group-list">{children}</div></div> }
function DetailRow({ label, value, highlighted }) { return <div className="detail-item"><span className="detail-label">{label}</span><span className="detail-value" style={highlighted?{fontWeight:'bold',color:'var(--cor-primaria)'}:{}}>{value}</span></div> }