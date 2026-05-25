/**
 * DARF / pagamentos fiscais via Supabase (runtime web).
 */

import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './ipcResponse'

const VALID_TIPOS = new Set(['DAY_TRADE', 'SWING_TRADE'])
const VALID_STATUS = new Set(['PENDENTE', 'PAGO', 'ATRASADO'])
const MONTH_KEY_PATTERN = /^\d{4}-\d{2}$/

function toNumber(value) {
  if (value == null || value === '') return null
  const num = Number(value)
  return Number.isFinite(num) ? num : value
}

function normalizeDarfRow(row) {
  if (!row) return row

  const normalized = {
    ...row,
    valor_esperado: toNumber(row.valor_esperado),
    valor_pago: toNumber(row.valor_pago)
  }

  delete normalized.user_id
  return normalized
}

function validateMonthKey(monthKey) {
  if (typeof monthKey !== 'string' || !MONTH_KEY_PATTERN.test(monthKey)) {
    throw new Error('monthKey inválido. Use o formato YYYY-MM.')
  }
}

function validateTipo(tipo) {
  if (!VALID_TIPOS.has(tipo)) {
    throw new Error('Tipo deve ser DAY_TRADE ou SWING_TRADE.')
  }
}

function validateSavePayload(paymentData) {
  const {
    monthKey,
    tipo,
    valorEsperado,
    dataVencimento
  } = paymentData ?? {}

  if (!monthKey || !tipo || valorEsperado === undefined || !dataVencimento) {
    throw new Error('Campos obrigatórios: monthKey, tipo, valorEsperado, dataVencimento.')
  }

  validateMonthKey(monthKey)
  validateTipo(tipo)
}

function mapSupabaseError(error, fallback) {
  if (!error) return fallback
  if (error.code === 'PGRST116') return 'Registro DARF não encontrado.'
  return error.message || fallback
}

async function requireUserId() {
  assertSupabaseConfigured('Fiscal')

  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Sessão expirada. Faça login novamente.')
  }

  return user.id
}

async function runFiscalAction(action) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    const data = await action()
    return ok(data)
  } catch (err) {
    return fail(err?.message || 'Erro inesperado ao processar fiscal.')
  }
}

export async function getAll() {
  return runFiscalAction(async () => {
    await requireUserId()

    const { data, error } = await supabase
      .from('darf_payments')
      .select('*')
      .order('month_key', { ascending: false })

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar pagamentos DARF.'))
    }

    return (data ?? []).map(normalizeDarfRow)
  })
}

export async function get(monthKey, tipo) {
  return runFiscalAction(async () => {
    await requireUserId()
    validateMonthKey(monthKey)
    validateTipo(tipo)

    const { data, error } = await supabase
      .from('darf_payments')
      .select('*')
      .eq('month_key', monthKey)
      .eq('tipo', tipo)
      .maybeSingle()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar pagamento DARF.'))
    }

    return normalizeDarfRow(data)
  })
}

export async function getByYear(year) {
  return runFiscalAction(async () => {
    await requireUserId()

    const yearStr = String(year)
    if (!/^\d{4}$/.test(yearStr)) {
      throw new Error('Ano inválido.')
    }

    const { data, error } = await supabase
      .from('darf_payments')
      .select('*')
      .like('month_key', `${yearStr}-%`)
      .order('month_key', { ascending: true })

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar pagamentos do ano.'))
    }

    return (data ?? []).map(normalizeDarfRow)
  })
}

export async function getPending() {
  return runFiscalAction(async () => {
    await requireUserId()

    const { data, error } = await supabase
      .from('darf_payments')
      .select('*')
      .in('status', ['PENDENTE', 'ATRASADO'])
      .order('data_vencimento', { ascending: true })

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar DARFs pendentes.'))
    }

    return (data ?? []).map(normalizeDarfRow)
  })
}

export async function save(paymentData) {
  return runFiscalAction(async () => {
    const userId = await requireUserId()
    validateSavePayload(paymentData)

    const {
      monthKey,
      tipo,
      valorEsperado,
      valorPago,
      dataVencimento,
      dataPagamento,
      status,
      observacoes
    } = paymentData

    const nextStatus = status || 'PENDENTE'
    if (!VALID_STATUS.has(nextStatus)) {
      throw new Error('Status inválido.')
    }

    const row = {
      user_id: userId,
      month_key: monthKey,
      tipo,
      valor_esperado: toNumber(valorEsperado) ?? 0,
      valor_pago: valorPago == null ? null : toNumber(valorPago),
      data_vencimento: dataVencimento,
      data_pagamento: dataPagamento || null,
      status: nextStatus,
      observacoes: observacoes || null
    }

    const { data, error } = await supabase
      .from('darf_payments')
      .upsert(row, { onConflict: 'user_id,month_key,tipo' })
      .select('id')
      .single()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao salvar pagamento DARF.'))
    }

    return { id: data?.id }
  })
}

export async function markPaid(monthKey, tipo, valorPago, dataPagamento) {
  return runFiscalAction(async () => {
    await requireUserId()
    validateMonthKey(monthKey)
    validateTipo(tipo)

    const { data, error } = await supabase
      .from('darf_payments')
      .update({
        valor_pago: toNumber(valorPago),
        data_pagamento: dataPagamento,
        status: 'PAGO'
      })
      .eq('month_key', monthKey)
      .eq('tipo', tipo)
      .select('id')
      .maybeSingle()

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao marcar DARF como pago.'))
    }

    if (!data) {
      throw new Error('Registro DARF não encontrado.')
    }

    return { changes: 1 }
  })
}

export async function updateOverdue() {
  return runFiscalAction(async () => {
    await requireUserId()

    const today = new Date().toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('darf_payments')
      .update({ status: 'ATRASADO' })
      .eq('status', 'PENDENTE')
      .lt('data_vencimento', today)
      .select('id')

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao atualizar DARFs atrasados.'))
    }

    return { updated: data?.length ?? 0 }
  })
}

export async function deletePayment(monthKey, tipo) {
  return runFiscalAction(async () => {
    await requireUserId()
    validateMonthKey(monthKey)
    validateTipo(tipo)

    const { data, error } = await supabase
      .from('darf_payments')
      .delete()
      .eq('month_key', monthKey)
      .eq('tipo', tipo)
      .select('id')

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao excluir pagamento DARF.'))
    }

    if (!data?.length) {
      throw new Error('Registro DARF não encontrado.')
    }

    return { deleted: true }
  })
}

export async function summary(year) {
  return runFiscalAction(async () => {
    await requireUserId()

    const yearStr = String(year)
    if (!/^\d{4}$/.test(yearStr)) {
      throw new Error('Ano inválido.')
    }

    const { data, error } = await supabase
      .from('darf_payments')
      .select('status, valor_esperado, valor_pago')
      .like('month_key', `${yearStr}-%`)

    if (error) {
      throw new Error(mapSupabaseError(error, 'Falha ao carregar resumo fiscal.'))
    }

    const rows = data ?? []
    const result = {
      total: rows.length,
      pagos: 0,
      pendentes: 0,
      atrasados: 0,
      totalEsperado: 0,
      totalPago: 0
    }

    for (const row of rows) {
      if (row.status === 'PAGO') result.pagos += 1
      if (row.status === 'PENDENTE') result.pendentes += 1
      if (row.status === 'ATRASADO') result.atrasados += 1
      result.totalEsperado += Number(row.valor_esperado) || 0
      result.totalPago += Number(row.valor_pago) || 0
    }

    return result
  })
}

export const fiscalService = {
  getAll,
  get,
  getByYear,
  getPending,
  save,
  markPaid,
  updateOverdue,
  delete: deletePayment,
  summary
}
