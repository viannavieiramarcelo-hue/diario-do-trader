import {
  APP_ACCESS_DENIED_MESSAGE,
  DEFAULT_ACCESS_SNAPSHOT,
  deriveSubscriptionFlags,
  getSubscriptionStatusLabel,
  normalizeAccessSnapshot
} from '../subscriptionAccessCore.js'

describe('subscriptionAccessCore', () => {
  test('normalizeAccessSnapshot aplica defaults seguros', () => {
    expect(normalizeAccessSnapshot(null)).toEqual({ ...DEFAULT_ACCESS_SNAPSHOT })
    expect(
      normalizeAccessSnapshot({ has_access: true, subscription_status: 'trialing' })
    ).toMatchObject({
      has_access: true,
      subscription_status: 'trialing'
    })
  })

  test('normalizeAccessSnapshot corrige status inválido e trial_days negativo', () => {
    expect(
      normalizeAccessSnapshot({
        has_access: true,
        subscription_status: 'pro',
        trial_days_remaining: -3
      })
    ).toMatchObject({
      subscription_status: 'expired',
      trial_days_remaining: 0
    })
  })

  test('getSubscriptionStatusLabel cobre todos os status conhecidos', () => {
    expect(getSubscriptionStatusLabel({ subscription_status: 'trialing' })).toBe('Trial gratuito')
    expect(getSubscriptionStatusLabel({ subscription_status: 'active' })).toBe('Assinatura ativa')
    expect(getSubscriptionStatusLabel({ subscription_status: 'past_due' })).toBe(
      'Pagamento pendente'
    )
    expect(getSubscriptionStatusLabel({ subscription_status: 'canceled' })).toBe(
      'Assinatura cancelada'
    )
    expect(getSubscriptionStatusLabel({ subscription_status: 'expired' })).toBe('Acesso expirado')
  })

  test('deriveSubscriptionFlags reflete trial, assinatura ativa e expirado', () => {
    expect(
      deriveSubscriptionFlags({
        has_access: true,
        subscription_status: 'trialing',
        trial_days_remaining: 5
      })
    ).toMatchObject({
      hasAppAccess: true,
      isTrialing: true,
      isExpired: false,
      trialDaysRemaining: 5,
      subscriptionStatusLabel: 'Trial gratuito'
    })

    expect(
      deriveSubscriptionFlags({
        has_access: true,
        subscription_status: 'active'
      })
    ).toMatchObject({
      hasAppAccess: true,
      isTrialing: false,
      isExpired: false,
      subscriptionStatusLabel: 'Assinatura ativa'
    })

    expect(
      deriveSubscriptionFlags({
        has_access: false,
        subscription_status: 'trialing'
      })
    ).toMatchObject({
      hasAppAccess: false,
      isTrialing: false,
      isExpired: true
    })
  })

  test('APP_ACCESS_DENIED_MESSAGE alinhada ao gate server-side', () => {
    expect(APP_ACCESS_DENIED_MESSAGE).toMatch(/trial expirado/i)
  })
})
