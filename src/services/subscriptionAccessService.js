/**
 * Acesso trial/assinatura via RPC get_my_access().
 */

import { normalizeAccessSnapshot } from '@shared/subscription/subscriptionAccessCore.js'

import { assertSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './ipcResponse'

export async function getMyAccess() {
  try {
    assertSupabaseConfigured('Assinatura')

    const { data, error } = await supabase.rpc('get_my_access')

    if (error) {
      return fail(error.message || 'Falha ao verificar acesso ao app.')
    }

    return ok(normalizeAccessSnapshot(data))
  } catch (err) {
    return fail(err?.message || 'Falha ao verificar acesso ao app.')
  }
}

export { normalizeAccessSnapshot }
