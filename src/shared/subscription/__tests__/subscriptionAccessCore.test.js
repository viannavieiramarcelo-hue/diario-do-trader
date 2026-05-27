import {
  DEFAULT_ACCESS_SNAPSHOT,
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

  test('getSubscriptionStatusLabel', () => {
    expect(getSubscriptionStatusLabel({ subscription_status: 'trialing' })).toBe('Trial gratuito')
    expect(getSubscriptionStatusLabel({ subscription_status: 'expired' })).toBe('Acesso expirado')
  })
})
