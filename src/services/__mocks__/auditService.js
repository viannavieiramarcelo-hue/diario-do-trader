import { ok } from './ipcResponse'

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
