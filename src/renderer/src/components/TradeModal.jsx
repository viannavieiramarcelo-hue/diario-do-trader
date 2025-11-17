import React, { useState } from 'react'

// Helpers
const nowISO = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16); 
}
const fmtDate = (d) => d ? d.replace(' ', 'T').slice(0, 16) : ''
const getPreview = (path) => {
  if (!path) return null;
  if (path.startsWith('data:')) return path;
  return `local-media://${path.replace(/\\/g, '/')}`;
}

export default function TradeModal({ isOpen, onClose, onTradeSaved, editData }) {
  if (!isOpen) return null

  // Inicialização Simples
  const [categoria, setCategoria] = useState(editData?.categoria || 'Day Trade')
  const [ativo, setAtivo] = useState(editData?.ativo || '')
  const [tipoAtivo, setTipoAtivo] = useState(editData?.tipo_ativo || 'Futuro')
  const [valorTick, setValorTick] = useState(editData?.valor_tick ?? 0.25)
  const [qtdContratos, setQtdContratos] = useState(editData?.qtd_contratos ?? 1)
  const [tipoOperacao, setTipoOperacao] = useState(editData?.tipo_operacao || 'Compra')
  const [tipoOrdem, setTipoOrdem] = useState(editData?.tipo_ordem || 'Mercado')
  const [tempoGrafico, setTempoGrafico] = useState(editData?.tempo_grafico || '5 min')
  const [datetimeEntrada, setDatetimeEntrada] = useState(editData ? fmtDate(editData.datetime_entrada) : nowISO())
  const [datetimeSaida, setDatetimeSaida] = useState(editData ? fmtDate(editData.datetime_saida) : '')
  const [precoEntrada, setPrecoEntrada] = useState(editData?.preco_entrada ?? '')
  const [precoSaida, setPrecoSaida] = useState(editData?.preco_saida ?? '')
  const [precoAlvo, setPrecoAlvo] = useState(editData?.preco_alvo ?? '')
  const [precoStop, setPrecoStop] = useState(editData?.preco_stop ?? '')
  const [custoOperacional, setCustoOperacional] = useState(editData?.custo_operacional ?? 0)
  const [irrfDescontado, setIrrfDescontado] = useState(editData?.irrf_descontado ?? 0)
  const [pathImagem, setPathImagem] = useState(editData?.path_imagem || '')
  const [pathVideo, setPathVideo] = useState(editData?.path_video || '')
  const [setup, setSetup] = useState(editData?.setup || '')
  const [contexto, setContexto] = useState(editData?.contexto || '')
  const [execucao, setExecucao] = useState(editData?.execucao || '')
  const [aprendizado, setAprendizado] = useState(editData?.aprendizado || '')

  // Handlers
  const onImg = (e) => e.target.files?.[0] && setPathImagem(e.target.files[0].path.replace(/\\/g, '/'))
  const onVid = (e) => e.target.files?.[0] && setPathVideo(e.target.files[0].path.replace(/\\/g, '/'))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const fmt = (d) => d ? d.replace('T', ' ') + ':00' : null
    
    const data = {
      categoria, ativo: ativo.toUpperCase(), tipo_ativo: tipoAtivo,
      valor_tick: parseFloat(valorTick), qtd_contratos: parseFloat(qtdContratos),
      tipo_operacao: tipoOperacao, tipo_ordem: tipoOrdem, tempo_grafico: tempoGrafico,
      datetime_entrada: fmt(datetimeEntrada), datetime_saida: fmt(datetimeSaida),
      preco_entrada: parseFloat(precoEntrada), preco_saida: parseFloat(precoSaida) || null,
      preco_alvo: parseFloat(precoAlvo) || null, preco_stop: parseFloat(precoStop) || null,
      custo_operacional: parseFloat(custoOperacional) || 0, irrf_descontado: parseFloat(irrfDescontado) || 0,
      path_imagem: pathImagem || null, path_video: pathVideo || null,
      setup: setup.toUpperCase(), contexto, execucao, aprendizado
    }

    try {
      const res = (editData?.id) 
        ? await window.api.updateTrade({ ...data, id: editData.id })
        : await window.api.addTrade(data)
      
      if (res.success) onTradeSaved()
      else alert('Erro: ' + res.message)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="modal-overlay trade-modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>{editData ? 'Editar Trade' : 'Novo Trade'}</h2>
        <form onSubmit={handleSubmit}>
          {/* Linha 1 */}
          <div className="form-row">
            <div className="form-group"><label>Categoria*</label><select autoFocus value={categoria} onChange={e=>setCategoria(e.target.value)}><option>Day Trade</option><option>Swing Trade</option></select></div>
            <div className="form-group"><label>Ativo*</label><input value={ativo} onChange={e=>setAtivo(e.target.value.toUpperCase())} maxLength={10} required /></div>
            <div className="form-group"><label>Tipo</label><select value={tipoAtivo} onChange={e=>setTipoAtivo(e.target.value)}><option>Ação</option><option>Futuro</option><option>Opção</option><option>Forex</option><option>Cripto</option></select></div>
          </div>
          
          {/* Linha 2 */}
          <div className="form-row">
            <div className="form-group"><label>Tick*</label><input type="number" step="0.01" value={valorTick} onChange={e=>setValorTick(e.target.value)} required /></div>
            <div className="form-group"><label>Qtd*</label><input type="number" step="0.01" value={qtdContratos} onChange={e=>setQtdContratos(e.target.value)} required /></div>
            <div className="form-group"><label>Op</label><select value={tipoOperacao} onChange={e=>setTipoOperacao(e.target.value)}><option>Compra</option><option>Venda</option></select></div>
          </div>

          {/* Linha 3 */}
          <div className="form-row">
             <div className="form-group"><label>Ordem</label><select value={tipoOrdem} onChange={e=>setTipoOrdem(e.target.value)}><option>Mercado</option><option>Limite</option><option>Stop</option></select></div>
             <div className="form-group"><label>Tempo</label><input value={tempoGrafico} onChange={e=>setTempoGrafico(e.target.value)} maxLength={5}/></div>
          </div>

          {/* Datas */}
          <div className="form-row">
             <div className="form-group"><label>Entrada*</label><input type="datetime-local" value={datetimeEntrada} onChange={e=>setDatetimeEntrada(e.target.value)} required/></div>
             <div className="form-group"><label>Saída</label><input type="datetime-local" value={datetimeSaida} onChange={e=>setDatetimeSaida(e.target.value)}/></div>
          </div>

          {/* Preços */}
          <div className="form-row">
             <div className="form-group"><label>P. Entrada*</label><input type="number" step="0.01" value={precoEntrada} onChange={e=>setPrecoEntrada(e.target.value)} required/></div>
             <div className="form-group"><label>P. Saída</label><input type="number" step="0.01" value={precoSaida} onChange={e=>setPrecoSaida(e.target.value)}/></div>
             <div className="form-group"><label>Alvo</label><input type="number" step="0.01" value={precoAlvo} onChange={e=>setPrecoAlvo(e.target.value)}/></div>
             <div className="form-group"><label>Stop</label><input type="number" step="0.01" value={precoStop} onChange={e=>setPrecoStop(e.target.value)}/></div>
          </div>

          {/* Custos */}
          <div className="form-row">
             <div className="form-group"><label>Custo</label><input type="number" step="0.01" value={custoOperacional} onChange={e=>setCustoOperacional(e.target.value)}/></div>
             <div className="form-group"><label>IRRF</label><input type="number" step="0.01" value={irrfDescontado} onChange={e=>setIrrfDescontado(e.target.value)}/></div>
          </div>

          {/* Mídia */}
          <div className="form-row">
            <div className="form-group">
              <label>Imagem</label>
              <input type="file" accept="image/*" onChange={onImg} />
              {pathImagem && <div className="image-preview"><img src={getPreview(pathImagem)} alt="Preview"/></div>}
            </div>
            <div className="form-group">
              <label>Vídeo</label>
              <input type="file" accept="video/*" onChange={onVid} />
            </div>
          </div>

          <div className="form-group"><label>Setup</label><input value={setup} onChange={e=>setSetup(e.target.value.toUpperCase())} maxLength={80}/></div>
          <div className="form-group"><label>Contexto</label><textarea value={contexto} onChange={e=>setContexto(e.target.value)}/></div>
          <div className="form-group"><label>Execução</label><textarea value={execucao} onChange={e=>setExecucao(e.target.value)}/></div>
          <div className="form-group"><label>Aprendizado</label><textarea value={aprendizado} onChange={e=>setAprendizado(e.target.value)}/></div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-secundario">Cancelar</button>
            <button type="submit">Salvar</button>
          </div>
        </form>
      </div>
    </div>
  )
}