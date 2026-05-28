/**
 * Importação de CSV Profit Pro via Supabase (runtime web).
 */

import { parseProfitCsv } from '@shared/import/profitCsvParser'
import {
  annotateDuplicatesWithKeys,
  duplicateKeysFromRows
} from '@shared/import/profitCsvDuplicates'
import { prepareProfitCsvTradesForInsert } from '@shared/import/profitCsvBulk'
import {
  chunkArray,
  formatProfitCsvImportLimitMessage,
  PROFIT_CSV_INSERT_BATCH_SIZE,
  PROFIT_CSV_MAX_IMPORT_ROWS
} from '@shared/import/profitCsvPolicy'
import { normalizeSeguiuPlanoToDb } from '@shared/trade/seguiuPlano.js'

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { AUDIT_ACTIONS, logAuditEvent } from './auditService.js'
import { fail, ok } from './serviceResponse'

const HEADER_MISSING_MSG =
  'Não consegui identificar o cabeçalho do CSV. Verifique se o arquivo é um relatório do Profit Pro.'

function computePlannedRiskSnapshot(trade) {
  const pe = Number(trade.preco_entrada)
  const rawStop = trade.preco_stop
  const ps = rawStop === null || rawStop === undefined || rawStop === '' ? NaN : Number(rawStop)
  const q = Number(trade.qtd_contratos)
  const tick = Number(trade.valor_tick)

  if (
    !Number.isFinite(pe) ||
    !Number.isFinite(ps) ||
    ps <= 0 ||
    !Number.isFinite(q) ||
    q <= 0 ||
    !Number.isFinite(tick) ||
    tick <= 0
  ) {
    return { risco_planejado_brl: null, risco_pts_ate_stop: null }
  }

  const pts = Math.abs(pe - ps)
  const brl = Math.round(pts * tick * q * 100) / 100
  return { risco_planejado_brl: brl, risco_pts_ate_stop: pts }
}

function buildTradeInsertRow(userId, sanitized) {
  const snap = computePlannedRiskSnapshot(sanitized)

  return {
    user_id: userId,
    categoria: sanitized.categoria ?? null,
    ativo: sanitized.ativo,
    tipo_ativo: sanitized.tipo_ativo ?? null,
    setup: sanitized.setup ?? null,
    tipo_operacao: sanitized.tipo_operacao,
    tipo_ordem: sanitized.tipo_ordem ?? null,
    tempo_grafico: sanitized.tempo_grafico ?? null,
    preco_entrada: sanitized.preco_entrada,
    preco_saida: sanitized.preco_saida ?? null,
    preco_stop: sanitized.preco_stop ?? null,
    preco_alvo: sanitized.preco_alvo ?? null,
    qtd_contratos: sanitized.qtd_contratos,
    valor_tick: sanitized.valor_tick,
    custo_operacional: sanitized.custo_operacional ?? 0,
    irrf_descontado: sanitized.irrf_descontado ?? 0,
    datetime_entrada: sanitized.datetime_entrada,
    datetime_saida: sanitized.datetime_saida ?? null,
    path_imagem: null,
    contexto: sanitized.contexto ?? null,
    execucao: sanitized.execucao ?? null,
    aprendizado: sanitized.aprendizado ?? null,
    seguiu_plano: normalizeSeguiuPlanoToDb(sanitized.seguiu_plano),
    estado_emocional: sanitized.estado_emocional ?? null,
    nota_execucao: sanitized.nota_execucao ?? null,
    contexto_mercado: sanitized.contexto_mercado ?? null,
    narrativa_bruta: sanitized.narrativa_bruta ?? null,
    atlas_analysis: sanitized.atlas_analysis ?? null,
    modelo_al_brooks: sanitized.modelo_al_brooks ?? null,
    mfe: sanitized.mfe ?? null,
    mae: sanitized.mae ?? null,
    risco_planejado_brl: snap.risco_planejado_brl,
    risco_pts_ate_stop: snap.risco_pts_ate_stop
  }
}

async function requireUserId() {
  assertSupabaseConfigured('Importação CSV')

  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  return user.id
}

function mapSupabaseError(error, fallback) {
  if (!error) return fallback
  return error.message || fallback
}

async function findExistingDuplicateKeys(trades, userId) {
  if (!trades.length) return new Set()

  const dates = [...new Set(trades.map((t) => t.datetime_entrada).filter(Boolean))]
  if (dates.length === 0) return new Set()

  const { data, error } = await supabase
    .from('trades')
    .select('ativo, datetime_entrada, qtd_contratos')
    .eq('user_id', userId)
    .in('datetime_entrada', dates)

  if (error) {
    throw new Error(mapSupabaseError(error, 'Falha ao verificar duplicatas.'))
  }

  return duplicateKeysFromRows(data ?? [])
}

async function annotateDuplicates(trades) {
  const userId = await requireUserId()
  const existing = await findExistingDuplicateKeys(trades, userId)
  return annotateDuplicatesWithKeys(trades, existing)
}

export async function parseProfitCsvFromFile(file) {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new Error('Arquivo inválido.')
  }

  await requireUserId()

  const buffer = await file.arrayBuffer()
  const parseResult = parseProfitCsv(buffer)

  if (parseResult.headerMissing) {
    throw new Error(HEADER_MISSING_MSG)
  }

  const annotated = await annotateDuplicates(parseResult.trades)

  if (annotated.length > PROFIT_CSV_MAX_IMPORT_ROWS) {
    throw new Error(formatProfitCsvImportLimitMessage(annotated.length))
  }

  return {
    trades: annotated,
    skipped: parseResult.skipped,
    accountMeta: parseResult.accountMeta,
    totalDetected: parseResult.trades.length,
    totalSkipped: parseResult.skipped.length,
    importLimit: PROFIT_CSV_MAX_IMPORT_ROWS
  }
}

export async function bulkCreateTrades(trades) {
  if (!Array.isArray(trades) || trades.length === 0) {
    throw new Error('Nenhum trade fornecido para importação.')
  }

  if (trades.length > PROFIT_CSV_MAX_IMPORT_ROWS) {
    throw new Error(formatProfitCsvImportLimitMessage(trades.length))
  }

  const userId = await requireUserId()
  const { prepared, failed: validationFailed } = prepareProfitCsvTradesForInsert(trades)

  if (prepared.length === 0) {
    return {
      inserted: 0,
      failed: validationFailed,
      ids: [],
      batchesAttempted: 0,
      batchesFailed: 0
    }
  }

  const ids = []
  const failed = [...validationFailed]
  const batches = chunkArray(prepared, PROFIT_CSV_INSERT_BATCH_SIZE)
  let batchesFailed = 0

  for (const batch of batches) {
    const rows = batch.map(({ sanitized }) => buildTradeInsertRow(userId, sanitized))

    const { data, error } = await supabase.from('trades').insert(rows).select('id')

    if (error) {
      batchesFailed += 1
      const message = mapSupabaseError(error, 'Falha ao importar lote.')

      for (const item of batch) {
        failed.push({
          lineNumber: item.lineNumber,
          errors: { _insert: message },
          trade: item.sanitized
        })
      }
      continue
    }

    ids.push(...(data ?? []).map((row) => row.id))
  }

  return {
    inserted: ids.length,
    failed,
    ids,
    batchesAttempted: batches.length,
    batchesFailed
  }
}

async function runImportAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    const data = await action()
    return ok(data)
  } catch (err) {
    if (err?.failed) {
      return fail(err.message || 'Falha na importação.', err.failed)
    }
    return fail(err?.message || 'Erro inesperado na importação.')
  }
}

export async function fetchParseProfitCsv(file) {
  return runImportAction(() => parseProfitCsvFromFile(file))
}

export async function fetchBulkCreateTrades(trades) {
  return runImportAction(async () => {
    const result = await bulkCreateTrades(trades)

    if (result.inserted === 0 && result.failed.length > 0) {
      const err = new Error(
        `${result.failed.length} trade(s) falharam. Nenhum registro foi importado.`
      )
      err.failed = result.failed
      throw err
    }

    if (result.inserted > 0) {
      await logAuditEvent(AUDIT_ACTIONS.DATA_IMPORTED, {
        entityType: 'import',
        metadata: {
          inserted: result.inserted,
          failed: result.failed.length,
          batches_attempted: result.batchesAttempted,
          batches_failed: result.batchesFailed,
          source: 'profit_csv'
        }
      })
    }

    return {
      inserted: result.inserted,
      ids: result.ids,
      failed: result.failed,
      partial: result.failed.length > 0,
      batchesAttempted: result.batchesAttempted,
      batchesFailed: result.batchesFailed
    }
  })
}

export const importService = {
  parseProfitCsvFromFile,
  bulkCreateTrades,
  fetchParseProfitCsv,
  fetchBulkCreateTrades
}
