/** Ações registradas em public.audit_log (espelham constraints SQL). */
export const AUDIT_ACTIONS = Object.freeze({
  TRADE_CREATED: 'trade.created',
  TRADE_UPDATED: 'trade.updated',
  TRADE_DELETED: 'trade.deleted',
  /** Legado — apenas leitura de registros antigos. */
  DATA_EXPORTED: 'data.exported',
  DATA_IMPORTED: 'data.imported',
  ACCOUNT_DELETED: 'account.deleted',
  /** Legado — apenas leitura de registros antigos. */
  PLAN_CHANGED: 'plan.changed',
  SUBSCRIPTION_CHANGED: 'subscription.changed'
})

/** Retenção padrão do audit log (dias) — espelha purge_audit_log no Postgres. */
export const AUDIT_LOG_RETENTION_DAYS = 365

/** Labels PT-BR para exibição em Configurações. */
export const AUDIT_ACTION_LABELS = Object.freeze({
  [AUDIT_ACTIONS.TRADE_CREATED]: 'Operação criada',
  [AUDIT_ACTIONS.TRADE_UPDATED]: 'Operação atualizada',
  [AUDIT_ACTIONS.TRADE_DELETED]: 'Operação excluída',
  [AUDIT_ACTIONS.DATA_EXPORTED]: 'Dados exportados (legado)',
  [AUDIT_ACTIONS.DATA_IMPORTED]: 'Trades importados (CSV)',
  [AUDIT_ACTIONS.ACCOUNT_DELETED]: 'Conta excluída',
  [AUDIT_ACTIONS.PLAN_CHANGED]: 'Plano alterado (legado)',
  [AUDIT_ACTIONS.SUBSCRIPTION_CHANGED]: 'Assinatura alterada'
})

/**
 * @param {string} action
 */
export function getAuditActionLabel(action) {
  return AUDIT_ACTION_LABELS[action] || action || 'Evento'
}

/**
 * @param {Record<string, unknown>} [metadata]
 */
export function summarizeAuditMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object') return ''

  const parts = []

  if (metadata.ativo) parts.push(String(metadata.ativo))
  if (metadata.trade_count != null) parts.push(`${metadata.trade_count} operações`)
  if (metadata.inserted != null) parts.push(`${metadata.inserted} importadas`)
  if (metadata.failed != null && Number(metadata.failed) > 0) {
    parts.push(`${metadata.failed} falharam`)
  }
  if (metadata.subscription_status) {
    parts.push(`status ${metadata.subscription_status}`)
  } else if (metadata.plan) {
    parts.push(`plano ${metadata.plan}`)
  }
  if (metadata.media_objects_removed != null) {
    parts.push(`${metadata.media_objects_removed} mídia(s)`)
  }

  return parts.join(' · ')
}

/**
 * @param {string} isoDate
 */
export function formatAuditTimestamp(isoDate) {
  if (!isoDate) return '—'
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date(isoDate))
  } catch {
    return isoDate
  }
}
