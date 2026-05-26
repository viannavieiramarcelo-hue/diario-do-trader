import { calculateTradeResult } from './math/tradeResult'
import { formatCurrency } from './math'

/**
 * Agrega resultado do pregão para o separador de data no Diário.
 * @param {object[]} trades - Trades do mesmo dia (já filtrados)
 * @returns {{ totalLiquido: number, wins: number, losses: number, breakeven: number, open: number, closed: number, winRate: number|null }}
 */
export function summarizeTradesForDay(trades) {
  let totalLiquido = 0
  let wins = 0
  let losses = 0
  let breakeven = 0
  let open = 0

  for (const trade of trades) {
    const { liquidoFiscal, isFechado } = calculateTradeResult(trade)
    if (!isFechado) {
      open++
      continue
    }
    totalLiquido += liquidoFiscal
    if (liquidoFiscal > 0) wins++
    else if (liquidoFiscal < 0) losses++
    else breakeven++
  }

  const closed = wins + losses + breakeven
  const winRate = closed > 0 ? Math.round((wins / closed) * 100) : null

  return { totalLiquido, wins, losses, breakeven, open, closed, winRate }
}

/**
 * Texto compacto para o separador de data (ex.: "−R$ 206,54 · 33% · 1V·2D").
 * @param {object[]} trades
 * @returns {string|null} null se não houver trades fechados e nenhum aberto relevante
 */
export function formatDaySummaryLabel(trades) {
  if (!trades?.length) return null

  const { totalLiquido, wins, losses, breakeven, open, closed, winRate } =
    summarizeTradesForDay(trades)

  if (closed === 0 && open > 0) {
    return `${open} ${open === 1 ? 'aberto' : 'abertos'}`
  }

  if (closed === 0) return null

  const parts = [formatCurrency(totalLiquido)]

  if (winRate != null) {
    parts.push(`${winRate}% acerto`)
  }

  const vd = []
  if (wins > 0) vd.push(`${wins}V`)
  if (losses > 0) vd.push(`${losses}D`)
  if (breakeven > 0) vd.push(`${breakeven}BE`)
  if (vd.length) parts.push(vd.join('·'))

  if (open > 0) parts.push(`+${open} aberto${open > 1 ? 's' : ''}`)

  return parts.join(' · ')
}
