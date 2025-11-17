// src/renderer/src/components/TradeCard.jsx
import React from 'react'

const getImageUrl = (path) => {
  if (!path) return null
  if (path.startsWith('data:')) return path 
  const normalized = path.replace(/\\/g, '/')
  return `local-media://${normalized}`
}

function formatarData(datetime) {
  if (!datetime) return ''
  const data = new Date(datetime.replace(' ', 'T'))
  return `${data.toLocaleDateString('pt-BR')} às ${data.toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}`
}

function formatarBRL(valor) {
  const prefixo = valor >= 0 ? '+ ' : ''
  return prefixo + valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatarPontos(pontos) {
  const prefixo = pontos >= 0 ? '+' : ''
  return `${prefixo}${pontos.toFixed(2)}pts`
}

function TradeCard({ trade }) {
  const {
    ativo, setup, datetime_entrada, tipo_operacao, preco_entrada, preco_saida,
    qtd_contratos, valor_tick, custo_operacional, irrf_descontado, path_imagem
  } = trade

  const imageSrc = getImageUrl(path_imagem)
  const isFechado = !!preco_saida && preco_saida > 0
  const status = isFechado ? 'FECHADO' : 'ABERTO'
  
  let resPontos = 0
  let resLiquido = 0

  if (isFechado) {
    const mult = tipo_operacao === 'Compra' ? 1 : -1
    resPontos = (preco_saida - preco_entrada) * mult
    const resBruto = resPontos * valor_tick * qtd_contratos
    const custos = (custo_operacional || 0) + (irrf_descontado || 0)
    resLiquido = resBruto - custos
  }
  
  const resultadoTipo = resLiquido >= 0 ? 'LUCRO' : 'PREJUÍZO'

  return (
    <div className="trade-card">
      <div className="card-image">
        {imageSrc ? (
          <img src={imageSrc} alt={`Gráfico ${ativo}`} loading="lazy" />
        ) : (
          <span>IMAGEM DO GRÁFICO</span>
        )}
      </div>
      <div className="card-content">
        <div className="card-row">
          <span className="card-ativo">{ativo}</span>
          <span className="card-data">{formatarData(datetime_entrada)}</span>
        </div>
        <div className="card-row">
          <span className="card-setup">{setup || 'Operação sem setup'}</span>
          <div className="card-tags-inline">
            {isFechado && <span className={`tag ${resultadoTipo === 'LUCRO' ? 'tag-lucro' : 'tag-prejuizo'}`}>{resultadoTipo}</span>}
            <span className={`tag ${isFechado ? 'tag-fechado' : 'tag-aberto'}`}>{status}</span>
          </div>
        </div>
        <div className="card-row">
          <div className={`card-resultado-compacto ${isFechado ? (resultadoTipo === 'LUCRO' ? 'lucro' : 'prejuizo') : ''}`}>
            {isFechado ? <>{formatarBRL(resLiquido)}<span>({formatarPontos(resPontos)})</span></> : "Em andamento..."}
          </div>
          <div className="card-tags-inline">
            <span className={`tag ${tipo_operacao === 'Compra' ? 'tag-compra' : 'tag-venda'}`}>{tipo_operacao.toUpperCase()}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
export default TradeCard