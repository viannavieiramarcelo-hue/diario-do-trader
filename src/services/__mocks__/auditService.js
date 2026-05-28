import { ok } from './serviceResponse'

export async function logAuditEvent() {
  return ok(null)
}

export async function getMyAuditLog() {
  return ok([])
}

export const auditService = {
  logAuditEvent,
  getMyAuditLog
}
