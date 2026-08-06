/**
 * CRUD de trades via Supabase (runtime web).
 */

import {
  validateQualitativePatch,
  validateTrade,
  validateTradeId
} from '@shared/validation/tradeValidator'
import { normalizeSeguiuPlanoToDb, normalizeSeguiuPlanoToForm } from '@shared/trade/seguiuPlano.js'
import {
  TRADE_DETAIL_SELECT,
  TRADE_LIST_SELECT,
  markTradeDetailLoaded
} from '@shared/trade/tradeColumns.js'

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import {
  isDataUrl,
  isHttpUrl,
  isStorageObjectPath,
  removeTradeMediaAtPath,
  resolveImagePathForSave
} from './mediaService.js'
import { fail, ok } from './serviceResponse'

const WRITABLE_FIELDS = [
  'categoria',
  'ativo',
  'tipo_ativo',
  'setup',
  'tipo_operacao',
  'tipo_ordem',
  'tempo_grafico',
  'preco_entrada',
  'preco_saida',
  'preco_stop',
  'preco_alvo',
  'qtd_contratos',
  'valor_tick',
  'custo_operacional',
  'irrf_descontado',
  'datetime_entrada',
  'datetime_saida',
  'path_imagem',
  'contexto',
  'execucao',
  'aprendizado',
  'seguiu_plano',
  'estado_emocional',
  'contexto_mercado',
  'narrativa_bruta',
  'atlas_analysis',
  'modelo_al_brooks',
  'risco_planejado_brl',
  'risco_pts_ate_stop'
]

const NUMERIC_FIELDS = [
  'preco_entrada',
  'preco_saida',
  'preco_stop',
  'preco_alvo',
  'qtd_contratos',
  'valor_tick',
  'custo_operacional',
  'irrf_descontado',
  'risco_planejado_brl',
  'risco_pts_ate_stop'
]

const TRADE_DETAIL_COLUMNS = TRADE_DETAIL_SELECT

function toNumber(value) {
  if (value == null || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : value
}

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

function toDbValue(field, value) {
  if (value === undefined || value === '') return null

  if (NUMERIC_FIELDS.includes(field)) {
    return toNumber(value)
  }

  if (field === 'seguiu_plano') {
    return normalizeSeguiuPlanoToDb(value)
  }

  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed === '' ? null : trimmed
  }

  return value ?? null
}

function buildWritableRow(sanitized, { path_imagem }) {
  const row = {}

  for (const field of WRITABLE_FIELDS) {
    if (!(field in sanitized)) continue

    if (field === 'path_imagem') {
      row.path_imagem = path_imagem ?? null
      continue
    }

    row[field] = toDbValue(field, sanitized[field])
  }

  return row
}

function normalizeTradeRow(row, { detail = false } = {}) {
  if (!row) return row

  const normalized = { ...row }

  for (const field of NUMERIC_FIELDS) {
    if (field in normalized) {
      normalized[field] = toNumber(normalized[field])
    }
  }

  if ('seguiu_plano' in normalized) {
    normalized.seguiu_plano = normalizeSeguiuPlanoToForm(normalized.seguiu_plano)
  }

  const rawImagePath = row.path_imagem

  normalized.is_favorite = Boolean(normalized.is_favorite)
  normalized.has_image = !!(rawImagePath && String(rawImagePath).length > 0)

  normalized.storage_path_imagem =
    rawImagePath &&
    (isStorageObjectPath(rawImagePath) || isDataUrl(rawImagePath) || isHttpUrl(rawImagePath))
      ? rawImagePath
      : null

  normalized.path_imagem = null

  delete normalized.user_id
  delete normalized.path_video

  return detail ? markTradeDetailLoaded(normalized) : normalized
}

async function requireUserId() {
  assertSupabaseConfigured('Trades')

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
  if (error.code === 'PGRST116') return 'Operação não encontrada.'
  return error.message || fallback
}

async function runTradeAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    const data = await action()
    return ok(data)
  } catch (err) {
    if (err?.errors) {
      return fail(err.message || 'Erro de validação', err.errors)
    }
    return fail(err?.message || 'Erro inesperado ao processar operação.')
  }
}

async function fetchTradeById(tradeId) {
  const { data, error } = await supabase
    .from('trades')
    .select(TRADE_DETAIL_COLUMNS)
    .eq('id', tradeId)
    .maybeSingle()

  if (error) {
    throw new Error(mapSupabaseError(error, 'Falha ao carregar operação.'))
  }

  if (!data) {
    throw new Error('Operação não encontrada.')
  }

  return normalizeTradeRow(data, { detail: true })
}

export async function getTradeById(tradeId) {
  return runTradeAction(async () => {
    const validation = validateTradeId(tradeId)
    if (!validation.valid) {
      throw new Error(validation.error)
    }

    await requireUserId()
    return fetchTradeById(tradeId)
  })
}

export async function getTrades() {
  return runTradeAction(async () => {
    await requireUserId()

    const { data, error } = await supabase
      .from('trades')
      .select(TRADE_LIST_SELECT)
      .order('datetime_entrada', { ascending: false })

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar operações.'))
    }

    return (data ?? []).map((row) => normalizeTradeRow(row))
  })
}

export async function addTrade(tradeData) {
  return runTradeAction(async () => {
    const userId = await requireUserId()

    const validation = validateTrade(tradeData)
    if (!validation.valid) {
      throw { message: 'Erro de validação', errors: validation.errors }
    }

    const processedData = { ...validation.sanitized }
    const snap = computePlannedRiskSnapshot(processedData)
    processedData.risco_planejado_brl = snap.risco_planejado_brl
    processedData.risco_pts_ate_stop = snap.risco_pts_ate_stop

    const row = {
      user_id: userId,
      ...buildWritableRow(processedData, {
        path_imagem: null
      })
    }

    const { data, error } = await supabase.from('trades').insert(row).select('id').single()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao criar operação.'))
    }

    const image = await resolveImagePathForSave({
      incoming: tradeData.path_imagem,
      existing: null,
      userId,
      tradeId: data.id
    })

    if (image.removeOld) {
      await removeTradeMediaAtPath(image.removeOld)
    }

    if (image.path !== null) {
      const { error: mediaUpdateError } = await supabase
        .from('trades')
        .update({
          path_imagem: image.path
        })
        .eq('id', data.id)

      if (mediaUpdateError) {
        throw new Error(mapSupabaseError(mediaUpdateError, 'Falha ao salvar mídia da operação.'))
      }
    }

    return fetchTradeById(data.id)
  })
}

export async function updateTrade(tradeData) {
  return runTradeAction(async () => {
    const userId = await requireUserId()

    const idValidation = validateTradeId(tradeData.id)
    if (!idValidation.valid) {
      throw new Error(idValidation.error)
    }

    const validation = validateTrade(tradeData)
    if (!validation.valid) {
      throw { message: 'Erro de validação', errors: validation.errors }
    }

    const { data: oldTrade, error: fetchError } = await supabase
      .from('trades')
      .select('path_imagem')
      .eq('id', tradeData.id)
      .maybeSingle()

    if (fetchError) {
      throw new Error(mapSupabaseError(fetchError, 'Falha ao carregar operação.'))
    }

    if (!oldTrade) {
      throw new Error('Operação não encontrada.')
    }

    const processedData = { ...validation.sanitized }
    const snap = computePlannedRiskSnapshot(processedData)
    processedData.risco_planejado_brl = snap.risco_planejado_brl
    processedData.risco_pts_ate_stop = snap.risco_pts_ate_stop

    const image = await resolveImagePathForSave({
      incoming: tradeData.path_imagem,
      existing: oldTrade.path_imagem,
      userId,
      tradeId: tradeData.id
    })

    if (image.removeOld) {
      await removeTradeMediaAtPath(image.removeOld)
    }

    const row = buildWritableRow(processedData, {
      path_imagem: image.path
    })

    const { error } = await supabase.from('trades').update(row).eq('id', tradeData.id)

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao atualizar operação.'))
    }

    return fetchTradeById(tradeData.id)
  })
}

export async function deleteTrade(tradeId) {
  return runTradeAction(async () => {
    await requireUserId()

    const validation = validateTradeId(tradeId)
    if (!validation.valid) {
      throw new Error(validation.error)
    }

    const { data: existing, error: fetchError } = await supabase
      .from('trades')
      .select('path_imagem')
      .eq('id', tradeId)
      .maybeSingle()

    if (fetchError) {
      throw new Error(mapSupabaseError(fetchError, 'Falha ao carregar operação.'))
    }

    if (!existing) {
      throw new Error('Operação não encontrada.')
    }

    try {
      if (existing.path_imagem) {
        await removeTradeMediaAtPath(existing.path_imagem)
      }
    } catch {
      // Não bloqueia exclusão se a mídia já foi removida manualmente.
    }

    const { data, error } = await supabase.from('trades').delete().eq('id', tradeId).select('id')

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao excluir operação.'))
    }

    if (!data?.length) {
      throw new Error('Operação não encontrada.')
    }

    return { deleted: tradeId }
  })
}

/**
 * Exclui vários trades de uma vez (seleção múltipla no Diário).
 * Remove as mídias associadas e apaga os registros em uma única query.
 *
 * @param {Array<string|number>} tradeIds
 * @returns {Promise<{ success: boolean, data?: { deletedIds: Array }, message?: string }>}
 */
export async function deleteTrades(tradeIds) {
  return runTradeAction(async () => {
    await requireUserId()

    const ids = Array.isArray(tradeIds) ? tradeIds : []
    if (ids.length === 0) {
      throw new Error('Nenhuma operação selecionada para exclusão.')
    }

    for (const id of ids) {
      const validation = validateTradeId(id)
      if (!validation.valid) {
        throw new Error(validation.error)
      }
    }

    const { data: existing, error: fetchError } = await supabase
      .from('trades')
      .select('id, path_imagem')
      .in('id', ids)

    if (fetchError) {
      throw new Error(mapSupabaseError(fetchError, 'Falha ao carregar operações.'))
    }

    if (!existing?.length) {
      throw new Error('Nenhuma das operações foi encontrada.')
    }

    // Mídias primeiro; falha individual não bloqueia a exclusão dos registros.
    await Promise.allSettled(
      existing
        .filter((t) => t.path_imagem)
        .map((t) => removeTradeMediaAtPath(t.path_imagem))
    )

    const foundIds = existing.map((t) => t.id)
    const { data, error } = await supabase
      .from('trades')
      .delete()
      .in('id', foundIds)
      .select('id')

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao excluir operações.'))
    }

    return { deletedIds: (data || []).map((t) => t.id) }
  })
}

export async function toggleFavorite(id, isFavorite) {
  return runTradeAction(async () => {
    await requireUserId()

    const validation = validateTradeId(id)
    if (!validation.valid) {
      throw new Error(validation.error)
    }

    const { data, error } = await supabase
      .from('trades')
      .update({ is_favorite: Boolean(isFavorite) })
      .eq('id', id)
      .select('id, is_favorite')
      .maybeSingle()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao atualizar favorito.'))
    }

    if (!data) {
      throw new Error('Operação não encontrada.')
    }

    return { id: data.id, isFavorite: Boolean(data.is_favorite) }
  })
}

/**
 * Atualiza só os campos do sinal comportamental (caminho rápido / 10s).
 * Não exige o payload completo do trade — evita o TradeModal para categorização.
 *
 * @param {string|number} tradeId
 * @param {object} partial - subset de setup | contexto_mercado | estado_emocional | seguiu_plano
 * @returns {Promise<{ success: boolean, data?: object, message?: string, errors?: object }>}
 */
export async function patchTradeQualitative(tradeId, partial) {
  return runTradeAction(async () => {
    await requireUserId()

    const idValidation = validateTradeId(tradeId)
    if (!idValidation.valid) {
      throw new Error(idValidation.error)
    }

    const validation = validateQualitativePatch(partial)
    if (!validation.valid) {
      throw { message: 'Erro de validação', errors: validation.errors }
    }

    const row = {}
    for (const [field, value] of Object.entries(validation.sanitized)) {
      row[field] = toDbValue(field, value)
    }

    const selectCols = ['id', ...Object.keys(row)].join(', ')
    const { data, error } = await supabase
      .from('trades')
      .update(row)
      .eq('id', tradeId)
      .select(selectCols)
      .maybeSingle()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao atualizar categorização.'))
    }

    if (!data) {
      throw new Error('Operação não encontrada.')
    }

    const result = { id: data.id }
    for (const field of Object.keys(row)) {
      if (field === 'seguiu_plano') {
        result.seguiu_plano = normalizeSeguiuPlanoToForm(data.seguiu_plano)
      } else {
        result[field] = data[field] ?? null
      }
    }

    return result
  })
}

export async function getDistinctSetups() {
  return runTradeAction(async () => {
    await requireUserId()

    const { data, error } = await supabase
      .from('trades')
      .select('setup')
      .not('setup', 'is', null)
      .neq('setup', '')

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar setups.'))
    }

    const grouped = new Map()

    for (const row of data ?? []) {
      const trimmed = String(row.setup ?? '').trim()
      if (!trimmed) continue

      const key = trimmed.toUpperCase()
      const existing = grouped.get(key)

      if (existing) {
        existing.count += 1
      } else {
        grouped.set(key, { value: trimmed, count: 1 })
      }
    }

    return Array.from(grouped.values())
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'pt-BR'))
      .slice(0, 50)
  })
}

export const tradesService = {
  getTrades,
  getTradeById,
  addTrade,
  updateTrade,
  deleteTrade,
  deleteTrades,
  toggleFavorite,
  patchTradeQualitative,
  getDistinctSetups
}
