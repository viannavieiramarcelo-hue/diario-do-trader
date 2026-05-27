import { createContext } from 'react'

import {
  DEFAULT_ACCESS_SNAPSHOT,
  getSubscriptionStatusLabel
} from '@shared/subscription/subscriptionAccessCore.js'

/** Trial + assinatura (Provider: {@link SubscriptionProvider}). */
export const SubscriptionContext = createContext(null)

export const DEFAULT_SUBSCRIPTION_STATE = {
  access: { ...DEFAULT_ACCESS_SNAPSHOT },
  profile: null,
  hasAppAccess: false,
  isTrialing: false,
  isExpired: true,
  trialDaysRemaining: 0,
  subscriptionStatusLabel: getSubscriptionStatusLabel(DEFAULT_ACCESS_SNAPSHOT),
  isLoading: false
}
