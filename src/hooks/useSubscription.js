import { useContext } from 'react'

import { SubscriptionContext, DEFAULT_SUBSCRIPTION_STATE } from '../contexts/subscriptionContext'
import {
  DEFAULT_ACCESS_SNAPSHOT,
  getSubscriptionStatusLabel
} from '@shared/subscription/subscriptionAccessCore.js'

const FALLBACK = {
  ...DEFAULT_SUBSCRIPTION_STATE,
  access: { ...DEFAULT_ACCESS_SNAPSHOT },
  subscriptionStatusLabel: getSubscriptionStatusLabel(DEFAULT_ACCESS_SNAPSHOT),
  refreshSubscription: async () => {}
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext)
  if (!ctx) {
    return FALLBACK
  }
  return ctx
}
