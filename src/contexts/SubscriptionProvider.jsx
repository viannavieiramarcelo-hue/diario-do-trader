import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'

import { SubscriptionContext } from './subscriptionContext'
import { useAuth } from '../hooks/useAuth'
import { getProfile } from '../services/settingsClient'
import { getMyAccess } from '../services/subscriptionAccessService'
import { DEFAULT_ACCESS_SNAPSHOT, getSubscriptionStatusLabel } from '@shared/subscription/subscriptionAccessCore.js'

/** Carrega get_my_access() + perfil (e-mail) para paywall e Configurações. */
export default function SubscriptionProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const [access, setAccess] = useState({ ...DEFAULT_ACCESS_SNAPSHOT })
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  const refreshSubscription = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setAccess({ ...DEFAULT_ACCESS_SNAPSHOT })
      setProfile(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)

    try {
      const [accessRes, profileRes] = await Promise.all([getMyAccess(), getProfile()])

      if (accessRes?.success && accessRes.data) {
        setAccess(accessRes.data)
      } else {
        setAccess({ ...DEFAULT_ACCESS_SNAPSHOT })
      }

      if (profileRes?.success && profileRes.data) {
        setProfile(profileRes.data)
      } else {
        setProfile(null)
      }
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, user?.id])

  useEffect(() => {
    void refreshSubscription()
  }, [refreshSubscription])

  const value = useMemo(() => {
    const hasAppAccess = access.has_access === true
    const isTrialing = hasAppAccess && access.subscription_status === 'trialing'
    const isExpired = !hasAppAccess

    return {
      access,
      profile,
      hasAppAccess,
      isTrialing,
      isExpired,
      trialDaysRemaining: access.trial_days_remaining ?? 0,
      subscriptionStatusLabel: getSubscriptionStatusLabel(access),
      isLoading,
      refreshSubscription
    }
  }, [access, profile, isLoading, refreshSubscription])

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>
}

SubscriptionProvider.propTypes = {
  children: PropTypes.node.isRequired
}
