/**
 * CRUD de trades via Supabase (runtime web).
 */

import { validateTrade, validateTradeId } from '@shared/validation/tradeValidator'
import {
  normalizeSeguiuPlanoToDb,
  normalizeSeguiuPlanoToForm
} from '@shared/trade/seguiuPlano.js'

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import {
  isDataUrl,
  isHttpUrl,
  isStorageObjectPath,
  removeTradeMediaAtPath,
  resolveImagePathForSave,
  resolveVideoPathForSave
} from './mediaService.js'
import { fail, ok } from './ipcResponse'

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
  'path_video',
  'contexto',
  'execucao',
  'aprendizado',
  'seguiu_plano',
  'estado_emocional',
  'nota_execucao',
  'contexto_mercado',
  'narrativa_bruta',
  'atlas_analysis',
  'modelo_al_brooks',
  'mfe',
  'mae',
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
  'mfe',
  'mae',
  'risco_planejado_brl',
  'risco_pts_ate_stop',
  'nota_execucao'
]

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

function buildWritableRow(sanitized, { path_imagem, path_video }) {
  const row = {}

  for (const field of WRITABLE_FIELDS) {
    if (!(field in sanitized)) continue

    if (field === 'path_imagem') {
      row.path_imagem = path_imagem ?? null
      continue
    }

    if (field === 'path_video') {
      row.path_video = path_video ?? null
      continue
    }

    row[field] = toDbValue(field, sanitized[field])
  }

  return row
}

function normalizeTradeRow(row) {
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
  const rawVideoPath = row.path_video

  normalized.is_favorite = Boolean(normalized.is_favorite)
  normalized.has_image = !!(rawImagePath && String(rawImagePath).length > 0)
  normalized.has_video = !!(rawVideoPath && String(rawVideoPath).length > 0)

  normalized.storage_path_imagem =
    rawImagePath &&
    (isStorageObjectPath(rawImagePath) || isDataUrl(rawImagePath) || isHttpUrl(rawImagePath))
      ? rawImagePath
      : null

  normalized.storage_path_video =
    rawVideoPath &&
    (isStorageObjectPath(rawVideoPath) || isDataUrl(rawVideoPath) || isHttpUrl(rawVideoPath))
      ? rawVideoPath
      : null

  normalized.path_imagem = null
  normalized.path_video = null

  delete normalized.user_id

  return normalized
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

export async function getTrades() {
  return runTradeAction(async () => {
    await requireUserId()

    const { data, error } = await supabase
      .from('trades')
      .select('*')
      .order('datetime_entrada', { ascending: false })

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar operações.'))
    }

    return (data ?? []).map(normalizeTradeRow)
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
        path_imagem: null,
        path_video: null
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

    const video = resolveVideoPathForSave(tradeData.path_video, null)

    if (image.removeOld) {
      await removeTradeMediaAtPath(image.removeOld)
    }

    if (image.path !== null || video.path !== null) {
      const { error: mediaUpdateError } = await supabase
        .from('trades')
        .update({
          path_imagem: image.path,
          path_video: video.path
        })
        .eq('id', data.id)

      if (mediaUpdateError) {
        throw new Error(mapSupabaseError(mediaUpdateError, 'Falha ao salvar mídia da operação.'))
      }
    }

    return { id: data.id }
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
      .select('path_imagem, path_video')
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

    const video = resolveVideoPathForSave(tradeData.path_video, oldTrade.path_video)

    if (image.removeOld) {
      await removeTradeMediaAtPath(image.removeOld)
    }

    const row = buildWritableRow(processedData, {
      path_imagem: image.path,
      path_video: video.path
    })

    const { error } = await supabase.from('trades').update(row).eq('id', tradeData.id)

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao atualizar operação.'))
    }

    return { id: tradeData.id }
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
  addTrade,
  updateTrade,
  deleteTrade,
  toggleFavorite,
  getDistinctSetups
}
