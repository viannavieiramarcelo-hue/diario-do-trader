/** Snapshot de acesso retornado por get_my_access() (Postgres JSONB). */

export const APP_ACCESS_DENIED_MESSAGE =
  'Assinatura ou trial expirado. Renove o acesso para continuar.'

export const SUBSCRIPTION_STATUSES = Object.freeze([
  'trialing',
  'active',
  'past_due',
  'canceled',
  'expired'
])

export const DEFAULT_ACCESS_SNAPSHOT = Object.freeze({
  has_access: false,
  subscription_status: 'expired',
  trial_ends_at: null,
  current_period_ends_at: null,
  trial_days_remaining: 0,
  access_reason: 'none'
})

/**
 * @param {unknown} raw
 */
export function normalizeAccessSnapshot(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ACCESS_SNAPSHOT }
  }

  const row = /** @type {Record<string, unknown>} */ (raw)
  const status = typeof row.subscription_status === 'string' ? row.subscription_status : 'expired'

  return {
    has_access: row.has_access === true,
    subscription_status: SUBSCRIPTION_STATUSES.includes(status) ? status : 'expired',
    trial_ends_at: typeof row.trial_ends_at === 'string' ? row.trial_ends_at : null,
    current_period_ends_at:
      typeof row.current_period_ends_at === 'string' ? row.current_period_ends_at : null,
    trial_days_remaining:
      typeof row.trial_days_remaining === 'number' ? Math.max(0, row.trial_days_remaining) : 0,
    access_reason: typeof row.access_reason === 'string' ? row.access_reason : 'none'
  }
}

/**
 * @param {ReturnType<typeof normalizeAccessSnapshot>} access
 */
export function getSubscriptionStatusLabel(access) {
  switch (access.subscription_status) {
    case 'trialing':
      return 'Trial gratuito'
    case 'active':
      return 'Assinatura ativa'
    case 'past_due':
      return 'Pagamento pendente'
    case 'canceled':
      return 'Assinatura cancelada'
    default:
      return 'Acesso expirado'
  }
}

/**
 * Flags de UI derivadas do snapshot de get_my_access().
 * @param {unknown} access
 */
export function deriveSubscriptionFlags(access) {
  const snapshot = normalizeAccessSnapshot(access)
  const hasAppAccess = snapshot.has_access === true

  return {
    access: snapshot,
    hasAppAccess,
    isTrialing: hasAppAccess && snapshot.subscription_status === 'trialing',
    isExpired: !hasAppAccess,
    trialDaysRemaining: snapshot.trial_days_remaining,
    subscriptionStatusLabel: getSubscriptionStatusLabel(snapshot)
  }
}
