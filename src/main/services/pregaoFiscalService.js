/**
 * Serviço de IRRF por pregão (main process).
 * Espelha a lógica de src/renderer/src/utils/math/dayFiscal.js
 */

import { dbAll, dbGet, dbRun } from '../utils/dbHelpers.js'

const DAY_TRADE_IRRF_RATE = 0.01

function round2(n) {
  return Math.round((parseFloat(n) || 0) * 100) / 100
}

function toLocalDateKey(datetimeInput) {
  if (!datetimeInput) return null
  const s = String(datetimeInput).trim().replace(' ', 'T')
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function isDayTrade(trade) {
  if (!trade?.datetime_entrada || !trade?.datetime_saida) return false
  const entrada = new Date(String(trade.datetime_entrada).replace(' ', 'T'))
  const saida = new Date(String(trade.datetime_saida).replace(' ', 'T'))
  return entrada.toDateString() === saida.toDateString()
}

function isCompra(tipoOperacao) {
  const t = String(tipoOperacao ?? '').trim().toLowerCase()
  return t === 'compra' || t === 'buy' || t === 'long'
}

function tradeLiquidoFiscal(trade) {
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

function sumDayLiquidoFiscal(trades) {
  let total = 0
  for (const t of trades) {
    if (!isDayTrade(t)) continue
    const { liquidoFiscal, isFechado } = tradeLiquidoFiscal(t)
    if (isFechado) total += liquidoFiscal
  }
  return round2(total)
}

function calculateDayIrrfFromNet(liquidoFiscalDia) {
  const net = parseFloat(liquidoFiscalDia) || 0
  if (net <= 0) return 0
  return round2(net * DAY_TRADE_IRRF_RATE)
}

function allocateDayIrrf(trades, irrfDia) {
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

async function getTradesForDateKey(dateKey) {
  if (!dateKey) return []
  return dbAll(
    `SELECT * FROM trades
     WHERE datetime_entrada IS NOT NULL
       AND (
         date(datetime_entrada) = date(?)
         OR substr(datetime_entrada, 1, 10) = ?
       )`,
    [dateKey, dateKey]
  )
}

/**
 * Recalcula IRRF do pregão e rateia nos trades (se não houver override manual).
 */
export async function recalculatePregaoFiscal(dateKey) {
  if (!dateKey) return null

  const trades = await getTradesForDateKey(dateKey)
  const liquidoFiscalDia = sumDayLiquidoFiscal(trades)
  const irrfAuto = calculateDayIrrfFromNet(liquidoFiscalDia)

  const row = await dbGet('SELECT * FROM pregao_fiscal WHERE date_key = ?', [dateKey])
  const manual = row?.irrf_manual_override === 1
  const irrfDia = manual ? round2(row.irrf_retido) : irrfAuto

  await dbRun(
    `INSERT INTO pregao_fiscal (date_key, irrf_retido, liquido_fiscal_dia, irrf_manual_override, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))
     ON CONFLICT(date_key) DO UPDATE SET
       irrf_retido = CASE WHEN pregao_fiscal.irrf_manual_override = 1 THEN pregao_fiscal.irrf_retido ELSE excluded.irrf_retido END,
       liquido_fiscal_dia = excluded.liquido_fiscal_dia,
       irrf_manual_override = pregao_fiscal.irrf_manual_override,
       updated_at = datetime('now')`,
    [dateKey, irrfDia, liquidoFiscalDia, manual ? 1 : 0]
  )

  const allocations = allocateDayIrrf(trades, irrfDia)
  for (const [tradeId, irrf] of allocations) {
    await dbRun('UPDATE trades SET irrf_descontado = ? WHERE id = ?', [irrf, tradeId])
  }
  for (const t of trades) {
    if (!allocations.has(t.id)) {
      await dbRun('UPDATE trades SET irrf_descontado = 0 WHERE id = ?', [t.id])
    }
  }

  return { dateKey, liquidoFiscalDia, irrfRetido: irrfDia, irrfAuto, isManual: manual }
}

export async function setPregaoFiscalManual(dateKey, irrfRetido) {
  if (!dateKey) {
    throw new Error('Data do pregão inválida.')
  }
  const trades = await getTradesForDateKey(dateKey)
  const liquidoFiscalDia = sumDayLiquidoFiscal(trades)
  const irrf = round2(Math.max(0, parseFloat(irrfRetido) || 0))

  await dbRun(
    `INSERT INTO pregao_fiscal (date_key, irrf_retido, liquido_fiscal_dia, irrf_manual_override, updated_at)
     VALUES (?, ?, ?, 1, datetime('now'))
     ON CONFLICT(date_key) DO UPDATE SET
       irrf_retido = excluded.irrf_retido,
       liquido_fiscal_dia = excluded.liquido_fiscal_dia,
       irrf_manual_override = 1,
       updated_at = datetime('now')`,
    [dateKey, irrf, liquidoFiscalDia]
  )

  const allocations = allocateDayIrrf(trades, irrf)
  for (const [tradeId, irrfTrade] of allocations) {
    await dbRun('UPDATE trades SET irrf_descontado = ? WHERE id = ?', [irrfTrade, tradeId])
  }
  for (const t of trades) {
    if (!allocations.has(t.id)) {
      await dbRun('UPDATE trades SET irrf_descontado = 0 WHERE id = ?', [t.id])
    }
  }

  return { dateKey, liquidoFiscalDia, irrfRetido: irrf, isManual: true }
}

export async function resetPregaoFiscalToAuto(dateKey) {
  await dbRun(
    `UPDATE pregao_fiscal SET irrf_manual_override = 0, updated_at = datetime('now') WHERE date_key = ?`,
    [dateKey]
  )
  return recalculatePregaoFiscal(dateKey)
}

export async function getAllPregaoFiscal() {
  return dbAll('SELECT * FROM pregao_fiscal ORDER BY date_key DESC')
}

export async function getPregaoFiscal(dateKey) {
  return dbGet('SELECT * FROM pregao_fiscal WHERE date_key = ?', [dateKey])
}

export function extractDateKeyFromTrade(trade) {
  return toLocalDateKey(trade?.datetime_entrada)
}

export async function recalculatePregaoForTrade(trade) {
  const dateKey = extractDateKeyFromTrade(trade)
  if (!dateKey) return null
  return recalculatePregaoFiscal(dateKey)
}

export async function recalculatePregaoForTradeId(tradeId) {
  const trade = await dbGet('SELECT datetime_entrada FROM trades WHERE id = ?', [tradeId])
  if (!trade) return null
  return recalculatePregaoForTrade(trade)
}
