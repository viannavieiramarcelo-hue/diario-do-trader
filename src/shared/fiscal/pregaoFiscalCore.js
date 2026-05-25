/**
 * Lógica pura de IRRF por pregão (sem I/O).
 * Espelha regras usadas no renderer (`dayFiscal.js`) e no main process.
 *
 * @module shared/fiscal/pregaoFiscalCore
 */

export const DAY_TRADE_IRRF_RATE = 0.01

export function round2(n) {
  return Math.round((parseFloat(n) || 0) * 100) / 100
}

export function toLocalDateKey(datetimeInput) {
  if (!datetimeInput) return null
  const s = String(datetimeInput).trim().replace(' ', 'T')
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function extractDateKeyFromTrade(trade) {
  return toLocalDateKey(trade?.datetime_entrada)
}

function isCompra(tipoOperacao) {
  const t = String(tipoOperacao ?? '').trim().toLowerCase()
  return t === 'compra' || t === 'buy' || t === 'long'
}

export function isDayTrade(trade) {
  if (!trade?.datetime_entrada || !trade?.datetime_saida) return false
  const entrada = new Date(String(trade.datetime_entrada).replace(' ', 'T'))
  const saida = new Date(String(trade.datetime_saida).replace(' ', 'T'))
  return entrada.toDateString() === saida.toDateString()
}

export function tradeLiquidoFiscal(trade) {
  if (!trade.preco_saida) return { liquidoFiscal: 0, isFechado: false }
  const pEntrada = parseFloat(trade.preco_entrada) || 0
  const pSaida = parseFloat(trade.preco_saida) || 0
  const qtd = parseFloat(trade.qtd_contratos) || 0
  const tickVal = parseFloat(trade.valor_tick) || 0
  const custoOp = parseFloat(trade.custo_operacional) || 0
  const mult = isCompra(trade.tipo_operacao) ? 1 : -1
  const pontos = round2((pSaida - pEntrada) * mult)
  const bruto = round2(pontos * tickVal * qtd)
  return { liquidoFiscal: round2(bruto - custoOp), isFechado: true }
}

export function sumDayLiquidoFiscal(trades) {
  let total = 0
  for (const t of trades) {
    if (!isDayTrade(t)) continue
    const { liquidoFiscal, isFechado } = tradeLiquidoFiscal(t)
    if (isFechado) total += liquidoFiscal
  }
  return round2(total)
}

export function calculateDayIrrfFromNet(liquidoFiscalDia) {
  const net = parseFloat(liquidoFiscalDia) || 0
  if (net <= 0) return 0
  return round2(net * DAY_TRADE_IRRF_RATE)
}

export function allocateDayIrrf(trades, irrfDia) {
  const eligible = trades
    .filter((t) => isDayTrade(t) && tradeLiquidoFiscal(t).isFechado)
    .map((t) => ({ id: t.id, lf: tradeLiquidoFiscal(t).liquidoFiscal }))

  const positive = eligible.filter((x) => x.lf > 0)
  const positiveSum = positive.reduce((s, x) => s + x.lf, 0)
  const out = new Map()

  let assigned = 0
  positive.forEach((row, index) => {
    let share = 0
    if (positiveSum > 0) {
      if (index === positive.length - 1) {
        share = round2(Math.max(0, irrfDia - assigned))
      } else {
        share = round2((irrfDia * row.lf) / positiveSum)
        assigned = round2(assigned + share)
      }
    }
    out.set(row.id, share)
  })

  for (const row of eligible) {
    if (!out.has(row.id)) out.set(row.id, 0)
  }
  return out
}
