/**
 * Debrief qualitativo do pregão (nota do dia) via Supabase.
 */

import {
  DAY_DEBRIEF_MAX_CHARS,
  sanitizeDayDebriefNota
} from '@shared/diary/dayDebriefPolicy.js'

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './serviceResponse'

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function validateDateKey(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY_PATTERN.test(dateKey)) {
    throw new Error('Data do pregão inválida.')
  }
}

function normalizeRow(row) {
  if (!row) return row
  const nota = typeof row.nota_dia === 'string' ? row.nota_dia.trim() : ''
  return {
    date_key: row.date_key,
    nota_dia: nota || null,
    updated_at: row.updated_at ?? null
  }
}

function mapSupabaseError(error, fallback) {
  if (!error) return fallback
  if (error.code === 'PGRST116') return 'Debrief do dia não encontrado.'
  return error.message || fallback
}

async function requireUserId() {
  assertSupabaseConfigured('Debrief do dia')

  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  return user.id
}

async function runAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    const data = await action()
    return ok(data)
  } catch (err) {
    return fail(err?.message || 'Erro inesperado ao processar o debrief do dia.')
  }
}

export async function getAll() {
  return runAction(async () => {
    await requireUserId()

    const { data, error } = await supabase
      .from('day_debriefs')
      .select('date_key, nota_dia, updated_at')
      .order('date_key', { ascending: false })

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar debriefs do dia.'))
    }

    return (data ?? []).map(normalizeRow)
  })
}

/**
 * Upsert da nota do dia. String vazia remove o registro.
 *
 * @param {string} dateKey
 * @param {string|null|undefined} notaDia
 */
export async function upsertNota(dateKey, notaDia) {
  return runAction(async () => {
    const userId = await requireUserId()
    validateDateKey(dateKey)

    const sanitized = sanitizeDayDebriefNota(notaDia)
    if (!sanitized.valid) {
      throw new Error(sanitized.error || 'Nota do dia inválida.')
    }

    if (!sanitized.sanitized) {
      const { error: deleteError } = await supabase
        .from('day_debriefs')
        .delete()
        .eq('user_id', userId)
        .eq('date_key', dateKey)

      if (deleteError) {
        throw new Error(mapSupabaseError(deleteError, 'Falha ao limpar o debrief do dia.'))
      }

      return { dateKey, notaDia: null }
    }

    const { data, error } = await supabase
      .from('day_debriefs')
      .upsert(
        {
          user_id: userId,
          date_key: dateKey,
          nota_dia: sanitized.sanitized
        },
        { onConflict: 'user_id,date_key' }
      )
      .select('date_key, nota_dia, updated_at')
      .single()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao salvar o debrief do dia.'))
    }

    const row = normalizeRow(data)
    return { dateKey: row.date_key, notaDia: row.nota_dia }
  })
}

export const dayDebriefService = {
  getAll,
  upsertNota,
  DAY_DEBRIEF_MAX_CHARS
}
