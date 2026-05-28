/**
 * Audit log — leitura e registro de eventos de compliance.
 */

import { AUDIT_ACTIONS } from '@shared/audit/auditActions.js'
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fail, ok } from './serviceResponse'

export { AUDIT_ACTIONS }

/**
 * @param {string} action
 * @param {{ entityType?: string, entityId?: string, metadata?: Record<string, unknown> }} [options]
 */
export async function logAuditEvent(
  action,
  { entityType = null, entityId = null, metadata = {} } = {}
) {
  if (!isSupabaseConfigured) return ok(null)

  try {
    assertSupabaseConfigured('Auditoria')

    const { data, error } = await supabase.rpc('log_audit_event', {
      p_action: action,
      p_entity_type: entityType,
      p_entity_id: entityId,
      p_metadata: metadata
    })

    if (error) {
      return fail(error.message || 'Falha ao registrar auditoria.')
    }

    return ok(data)
  } catch (err) {
    return fail(err?.message || 'Falha ao registrar auditoria.')
  }
}

/**
 * @param {number} [limit]
 */
export async function getMyAuditLog(limit = 50) {
  if (!isSupabaseConfigured) {
    return fail('Supabase não configurado.')
  }

  try {
    assertSupabaseConfigured('Auditoria')

    const { data, error } = await supabase.rpc('get_my_audit_log', {
      p_limit: limit
    })

    if (error) {
      return fail(error.message || 'Falha ao carregar trilha de auditoria.')
    }

    return ok(data ?? [])
  } catch (err) {
    return fail(err?.message || 'Falha ao carregar trilha de auditoria.')
  }
}

export const auditService = {
  logAuditEvent,
  getMyAuditLog
}
