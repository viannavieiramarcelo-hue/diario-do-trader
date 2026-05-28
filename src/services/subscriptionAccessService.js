/**
 * Acesso trial/assinatura via RPC get_my_access().
 */

import { normalizeAccessSnapshot } from '@shared/subscription/subscriptionAccessCore.js'
import { getCachedMyAccess } from '@shared/cache/sessionRequestCache.js'

import { assertSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './serviceResponse'

async function fetchMyAccess() {
  assertSupabaseConfigured('Assinatura')

  const { data, error } = await supabase.rpc('get_my_access')

  if (error) {
    return fail(error.message || 'Falha ao verificar acesso ao app.')
  }

  return ok(normalizeAccessSnapshot(data))
}

export async function getMyAccess(options = {}) {
  try {
    return await getCachedMyAccess(fetchMyAccess, options)
  } catch (err) {
    return fail(err?.message || 'Falha ao verificar acesso ao app.')
  }
}

export { normalizeAccessSnapshot }
