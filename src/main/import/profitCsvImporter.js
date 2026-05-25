/**
 * Importador em lote de trades parseados do Profit Pro (SQLite / Electron).
 *
 * @module import/profitCsvImporter
 */

import { dbAll, dbRun } from '../utils/dbHelpers.js'
import { validateTrade } from '@shared/validation/tradeValidator.js'
import {
  annotateDuplicatesWithKeys,
  duplicateKeysFromRows
} from '@shared/import/profitCsvDuplicates.js'

export async function findExistingMatches(trades) {
  if (!trades.length) return new Set()

  const placeholders = trades.map(() => '?').join(',')
  const datesParam = trades.map((t) => t.datetime_entrada)

  const rows = await dbAll(
    `SELECT ativo, datetime_entrada, qtd_contratos
       FROM trades
      WHERE datetime_entrada IN (${placeholders})`,
    datesParam
  )

  return duplicateKeysFromRows(rows)
}

export async function annotateDuplicates(trades) {
  const existing = await findExistingMatches(trades)
  return annotateDuplicatesWithKeys(trades, existing)
}

function stripMetaAndSanitize(trade) {
  // eslint-disable-next-line no-unused-vars
  const { _meta, ...rest } = trade
  return rest
}

export async function bulkInsertTrades(trades) {
  if (!Array.isArray(trades) || trades.length === 0) {
    return { inserted: 0, failed: [], ids: [] }
  }

  const prepared = []
  const failed = []
  for (const raw of trades) {
    const trade = stripMetaAndSanitize(raw)
    const validation = validateTrade(trade)
    if (!validation.valid) {
      failed.push({
        lineNumber: raw._meta?.lineNumber ?? null,
        errors: validation.errors,
        trade
      })
    } else {
      prepared.push({
        sanitized: validation.sanitized,
        lineNumber: raw._meta?.lineNumber ?? null
      })
    }
  }

  if (failed.length > 0) {
    return { inserted: 0, failed, ids: [] }
  }

  const sql = `
    INSERT INTO trades (
      categoria, ativo, tipo_ativo, setup, tipo_operacao, tipo_ordem, tempo_grafico,
      preco_entrada, preco_saida, preco_stop, preco_alvo, qtd_contratos, valor_tick,
      custo_operacional, irrf_descontado, datetime_entrada, datetime_saida,
      path_imagem, path_video, contexto, execucao, aprendizado, seguiu_plano,
      estado_emocional, nota_execucao, contexto_mercado, narrativa_bruta, atlas_analysis,
      modelo_al_brooks, mfe, mae, risco_planejado_brl, risco_pts_ate_stop
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `

  const ids = []
  await dbRun('BEGIN TRANSACTION', [])
  try {
    for (const { sanitized } of prepared) {
      const params = [
        sanitized.categoria,
        sanitized.ativo,
        sanitized.tipo_ativo,
        sanitized.setup,
        sanitized.tipo_operacao,
        sanitized.tipo_ordem,
        sanitized.tempo_grafico,
        sanitized.preco_entrada,
        sanitized.preco_saida,
        sanitized.preco_stop,
        sanitized.preco_alvo,
        sanitized.qtd_contratos,
        sanitized.valor_tick,
        sanitized.custo_operacional,
        sanitized.irrf_descontado,
        sanitized.datetime_entrada,
        sanitized.datetime_saida,
        sanitized.path_imagem,
        sanitized.path_video,
        sanitized.contexto,
        sanitized.execucao,
        sanitized.aprendizado,
        sanitized.seguiu_plano ?? null,
        sanitized.estado_emocional ?? null,
        sanitized.nota_execucao ?? null,
        sanitized.contexto_mercado ?? null,
        sanitized.narrativa_bruta ?? null,
        sanitized.atlas_analysis ?? null,
        sanitized.modelo_al_brooks ?? null,
        sanitized.mfe ?? null,
        sanitized.mae ?? null,
        null,
        null
      ]
      const result = await dbRun(sql, params)
      ids.push(result.lastID)
    }
    await dbRun('COMMIT', [])
  } catch (err) {
    await dbRun('ROLLBACK', []).catch(() => {})
    throw err
  }

  return { inserted: ids.length, failed: [], ids }
}
