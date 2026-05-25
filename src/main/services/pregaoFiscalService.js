/**
 * Serviço de IRRF por pregão (main process) — persistência SQLite.
 * Cálculos em @shared/fiscal/pregaoFiscalCore.
 */

import { dbAll, dbGet, dbRun } from '../utils/dbHelpers.js'
import {
  allocateDayIrrf,
  calculateDayIrrfFromNet,
  extractDateKeyFromTrade,
  round2,
  sumDayLiquidoFiscal
} from '@shared/fiscal/pregaoFiscalCore.js'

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

export { extractDateKeyFromTrade } from '@shared/fiscal/pregaoFiscalCore.js'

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
