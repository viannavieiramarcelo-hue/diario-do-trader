/* eslint-disable react/prop-types, react-refresh/only-export-components */
/**
 * Harness de preview (dev-only) da coluna direita do modal de trade.
 * Acesse: http://localhost:5199/preview-trade-column.html
 */
import '../assets/main.css'
import '../components/MarkdownContent.css'
import '../components/TradeDetailModal.css'

import { createRoot } from 'react-dom/client'
import TradeDetailHeader from '../components/TradeDetailHeader'
import TradeNarrativeTab from '../components/TradeNarrativeTab'
import { calculateTradeResult, calculateRMultiple, calculateEfficiencyIndex } from '../utils/math'
import { toSafeNumber } from '../utils'

const noop = () => {}

function buildMetrics(trade) {
  const base = calculateTradeResult(trade)
  let duration = 'N/A'
  if (trade.datetime_entrada && trade.datetime_saida) {
    const diffMins = Math.floor(
      (new Date(trade.datetime_saida) - new Date(trade.datetime_entrada)) / 60000
    )
    duration = diffMins < 60 ? `${diffMins}m` : `${Math.floor(diffMins / 60)}h ${diffMins % 60}m`
  }
  const rMultiple = calculateRMultiple(trade)
  const efficiency = calculateEfficiencyIndex(trade)
  return {
    ...base,
    isProfit: base.liquido > 0,
    custosOp: toSafeNumber(trade.custo_operacional),
    irrf: toSafeNumber(trade.irrf_descontado),
    duration,
    rMultiple: rMultiple.isValid ? rMultiple.value : null,
    efficiency: efficiency.isValid ? efficiency.value : null
  }
}

const tradeLoss = {
  id: 1,
  ativo: 'WINFUT',
  tipo_operacao: 'Venda',
  datetime_entrada: '2026-07-01 10:30:00',
  datetime_saida: '2026-07-01 10:47:00',
  preco_entrada: 136750,
  preco_saida: 137475,
  preco_stop: 137100,
  preco_alvo: 135800,
  qtd_contratos: 2,
  valor_tick: 0.2,
  custo_operacional: 2.58,
  irrf_descontado: 0.12,
  setup: 'H2 de Compra',
  seguiu_plano: 1,
  estado_emocional: 'Calmo',
  contexto_mercado: 'A favor da Tendência',
  contexto:
    'O dia começou com o mercado congestionado, um grande doji na abertura, aguardando o Payroll. Após a notícia, tivemos um enorme spike de alta, rompendo a consolidação e estabelecendo uma Tendência de Alta clara.\n\nEsperei pacientemente o pullback. Quando os preços corrigiram até a EMA, observei a tentativa de rompimento para baixo falhar e, em seguida, um candle de alta engolfar o anterior. Entrei com confiança, mantendo a calma.',
  execucao: '',
  aprendizado:
    'Não vender força em spike pós-notícia. Se a tese era H2 de compra, a venda nunca deveria ter existido — e o stop é inegociável.'
}

const tradeWin = {
  id: 2,
  ativo: 'WINFUT',
  tipo_operacao: 'Compra',
  datetime_entrada: '2026-07-01 11:12:00',
  datetime_saida: '2026-07-01 11:58:00',
  preco_entrada: 137300,
  preco_saida: 138010,
  preco_stop: 137050,
  preco_alvo: 138100,
  qtd_contratos: 2,
  valor_tick: 0.2,
  custo_operacional: 2.58,
  irrf_descontado: 1.4,
  setup: 'H2 em Tendência de Alta',
  seguiu_plano: 1,
  estado_emocional: 'Calmo',
  contexto_mercado: 'A favor da Tendência',
  contexto:
    'Tendência de alta clara após o spike do Payroll. Esperei pacientemente o pullback. Quando os preços corrigiram até a EMA, observei a tentativa de rompimento para baixo falhar e, em seguida, um candle de alta engolfar o anterior.',
  execucao:
    'Entrada no rompimento da máxima do sinal, stop abaixo da mínima do pullback. Parcial no alvo 1 e saída no teste da máxima anterior. Execução precisa, mantendo a calma.'
}

const tradeCsv = {
  id: 3,
  ativo: 'WDOFUT',
  tipo_operacao: 'Compra',
  datetime_entrada: '2026-07-01 14:05:00',
  datetime_saida: '2026-07-01 14:21:00',
  preco_entrada: 5751.5,
  preco_saida: 5755.0,
  qtd_contratos: 1,
  valor_tick: 10,
  custo_operacional: 1.02,
  irrf_descontado: 0.03
}

function Column({ trade, label }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ color: '#888f9b', fontSize: 12, fontFamily: 'monospace' }}>{label}</span>
      <div
        className="detail-journal"
        style={{
          width: 500,
          height: '85vh',
          border: '1px solid #2a2f38',
          borderRadius: 16,
          overflow: 'hidden',
          flexShrink: 0
        }}
      >
        <TradeDetailHeader trade={trade} onEdit={noop} onDeleteClick={noop} onClose={noop} />
        <div className="scroll-container custom-scrollbar">
          <TradeNarrativeTab trade={trade} metrics={buildMetrics(trade)} onEdit={noop} />
        </div>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <div
    style={{
      display: 'flex',
      gap: 24,
      padding: 24,
      background: '#0f1115',
      minHeight: '100vh',
      alignItems: 'flex-start'
    }}
  >
    <Column trade={tradeLoss} label="loss + stop violado + lição" />
    <Column trade={tradeWin} label="gain + sem lição" />
    <Column trade={tradeCsv} label="csv-only (quantitativo)" />
  </div>
)
