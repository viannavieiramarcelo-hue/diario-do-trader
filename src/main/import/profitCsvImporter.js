/**
 * Importador em lote de trades parseados do Profit Pro.
 *
 * - Usa o mesmo validador server-side dos trades manuais (`validateTrade`)
 * - Insere tudo dentro de uma transação SQLite: se 1 trade falhar, nenhum é
 *   gravado (estado tudo-ou-nada).
 * - Detecta duplicatas antes de inserir e devolve um relatório detalhado.
 *
 * @module import/profitCsvImporter
 */

import { dbAll, dbRun } from '../utils/dbHelpers.js'
import { validateTrade } from '../validation/tradeValidator.js'

/**
 * Procura duplicatas no banco para um conjunto de trades a importar.
 * Considera duplicata: mesmo ativo + mesmo `datetime_entrada` + mesma qtd.
 *
 * @param {Array<Object>} trades - Trades parseados (com `_meta` ainda)
 * @returns {Promise<Set<string>>} Set de chaves "ativo|datetime_entrada|qtd" que já existem.
 */
export async function findExistingMatches(trades) {
  if (!trades.length) return new Set()

  const placeholders = trades.map(() => '?').join(',')
  const datesParam = trades.map((t) => t.datetime_entrada)

  // Filtra primeiro por datetime_entrada para reduzir o universo
  const rows = await dbAll(
    `SELECT ativo, datetime_entrada, qtd_contratos
       FROM trades
      WHERE datetime_entrada IN (${placeholders})`,
    datesParam
  )

  const set = new Set()
  for (const row of rows) {
    set.add(`${row.ativo}|${row.datetime_entrada}|${row.qtd_contratos}`)
  }
  return set
}

/**
 * Marca cada trade com a flag `_meta.isDuplicate` consultando o banco.
 * Não muta o array original; devolve novo array.
 *
 * @param {Array<Object>} trades
 * @returns {Promise<Array<Object>>}
 */
export async function annotateDuplicates(trades) {
  const existing = await findExistingMatches(trades)
  return trades.map((trade) => {
    const key = `${trade.ativo}|${trade.datetime_entrada}|${trade.qtd_contratos}`
    return {
      ...trade,
      _meta: {
        ...(trade._meta || {}),
        isDuplicate: existing.has(key)
      }
    }
  })
}

/**
 * Remove o objeto `_meta` e qualquer campo que o validador rejeite.
 *
 * @param {Object} trade
 * @returns {Object}
 */
function stripMetaAndSanitize(trade) {
  // eslint-disable-next-line no-unused-vars
  const { _meta, ...rest } = trade
  return rest
}

/**
 * Insere os trades em uma única transação SQLite.
 *
 * @param {Array<Object>} trades - Trades já validados pelo parser (sem `_meta` será removido aqui)
 * @returns {Promise<{
 *   inserted: number,
 *   failed: Array<{ lineNumber: number, errors: object, trade: Object }>,
 *   ids: number[]
 * }>}
 */
export async function bulkInsertTrades(trades) {
  if (!Array.isArray(trades) || trades.length === 0) {
    return { inserted: 0, failed: [], ids: [] }
  }

  // 1) Valida todos antes de abrir transação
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

  // Se algum falhou, aborta antes de tocar o banco (princípio fail-fast).
  if (failed.length > 0) {
    return { inserted: 0, failed, ids: [] }
  }

  // 2) Insere em transação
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
        null, // risco_planejado_brl (Profit não traz stop)
        null // risco_pts_ate_stop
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
