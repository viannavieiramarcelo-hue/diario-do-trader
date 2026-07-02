/**
 * IRRF por pregão via Supabase (runtime web).
 * Recálculo/rateio delegado à RPC `recalculate_pregao_fiscal_for_date`.
 */

import { calculateDayIrrfFromNet, round2 } from '@shared/fiscal/pregaoFiscalCore.js'

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './serviceResponse'

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function toNumber(value) {
  if (value == null || value === '') return 0
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

function validateDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY_PATTERN.test(dateKey)) {
    throw new Error('Data do pregão inválida.')
  }
}

function normalizePregaoRow(row) {
  if (!row) return row

  const normalized = {
    ...row,
    irrf_retido: toNumber(row.irrf_retido),
    liquido_fiscal_dia: toNumber(row.liquido_fiscal_dia),
    irrf_manual_override: Boolean(row.irrf_manual_override),
    custos_dia: toNumber(row.custos_dia)
  }

  delete normalized.user_id
  return normalized
}

function toMutationResult(row) {
  const liquidoFiscalDia = toNumber(row?.liquido_fiscal_dia)
  const irrfRetido = toNumber(row?.irrf_retido)
  const isManual = Boolean(row?.irrf_manual_override)

  return {
    dateKey: row?.date_key,
    liquidoFiscalDia,
    irrfRetido,
    irrfAuto: calculateDayIrrfFromNet(liquidoFiscalDia),
    isManual,
    custosDia: toNumber(row?.custos_dia)
  }
}

function mapSupabaseError(error, fallback) {
  if (!error) return fallback
  if (error.code === 'PGRST116') return 'Registro de pregão não encontrado.'
  return error.message || fallback
}

async function requireUserId() {
  assertSupabaseConfigured('Pregão fiscal')

  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  return user.id
}

async function runPregaoAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    const data = await action()
    return ok(data)
  } catch (err) {
    return fail(err?.message || 'Erro inesperado ao processar pregão fiscal.')
  }
}

async function fetchPregaoRow(userId, dateKey) {
  const { data, error } = await supabase
    .from('pregao_fiscal')
    .select('*')
    .eq('user_id', userId)
    .eq('date_key', dateKey)
    .maybeSingle()

  if (error) {
    throw new Error(mapSupabaseError(error, 'Falha ao carregar pregão fiscal.'))
  }

  return normalizePregaoRow(data)
}

async function invokeRecalculate(dateKey) {
  const { error } = await supabase.rpc('recalculate_pregao_fiscal_for_date', {
    p_date_key: dateKey
  })

  if (error) {
    throw new Error(mapSupabaseError(error, 'Falha ao recalcular IRRF do pregão.'))
  }
}

export async function getAll() {
  return runPregaoAction(async () => {
    await requireUserId()

    const { data, error } = await supabase
      .from('pregao_fiscal')
      .select('*')
      .order('date_key', { ascending: false })

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar pregões fiscais.'))
    }

    return (data ?? []).map(normalizePregaoRow)
  })
}

export async function setManual(dateKey, irrfRetido) {
  return runPregaoAction(async () => {
    const userId = await requireUserId()
    validateDateKey(dateKey)

    const irrf = round2(Math.max(0, parseFloat(irrfRetido) || 0))

    const { error: upsertError } = await supabase.from('pregao_fiscal').upsert(
      {
        user_id: userId,
        date_key: dateKey,
        irrf_retido: irrf,
        liquido_fiscal_dia: 0,
        irrf_manual_override: true
      },
      { onConflict: 'user_id,date_key' }
    )

    if (upsertError) {
      throw new Error(mapSupabaseError(upsertError, 'Falha ao salvar IRRF manual.'))
    }

    await invokeRecalculate(dateKey)
    const row = await fetchPregaoRow(userId, dateKey)
    return toMutationResult(row)
  })
}

export async function setCustos(dateKey, custosDia) {
  return runPregaoAction(async () => {
    const userId = await requireUserId()
    validateDateKey(dateKey)

    const custos = round2(Math.max(0, parseFloat(custosDia) || 0))

    const { error: upsertError } = await supabase.from('pregao_fiscal').upsert(
      {
        user_id: userId,
        date_key: dateKey,
        custos_dia: custos
      },
      { onConflict: 'user_id,date_key' }
    )

    if (upsertError) {
      throw new Error(mapSupabaseError(upsertError, 'Falha ao salvar os custos do pregão.'))
    }

    await invokeRecalculate(dateKey)
    const row = await fetchPregaoRow(userId, dateKey)
    return toMutationResult(row)
  })
}

export async function resetAuto(dateKey) {
  return runPregaoAction(async () => {
    const userId = await requireUserId()
    validateDateKey(dateKey)

    const { error: updateError } = await supabase
      .from('pregao_fiscal')
      .update({ irrf_manual_override: false })
      .eq('user_id', userId)
      .eq('date_key', dateKey)

    if (updateError) {
      throw new Error(mapSupabaseError(updateError, 'Falha ao restaurar IRRF automático.'))
    }

    await invokeRecalculate(dateKey)
    const row = await fetchPregaoRow(userId, dateKey)
    return toMutationResult(row)
  })
}

export const pregaoFiscalService = {
  getAll,
  setManual,
  setCustos,
  resetAuto
}
