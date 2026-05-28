/**
 * Exclusão permanente da conta (LGPD) via Edge Function account-delete.
 */

import { assertSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './serviceResponse'

export async function deleteMyAccount() {
  assertSupabaseConfigured('Exclusão de conta')

  const { data, error } = await supabase.functions.invoke('account-delete', { body: {} })

  if (error) {
    return fail(error.message || 'Falha ao excluir conta.')
  }

  if (data && data.success === false) {
    return fail(data.message || 'Falha ao excluir conta.', data.errors ?? null)
  }

  return ok(data?.data ?? { deleted: true })
}

export const accountService = {
  deleteMyAccount
}
