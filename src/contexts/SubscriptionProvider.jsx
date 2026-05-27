import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'

import { SubscriptionContext } from './subscriptionContext'
import { useAuth } from '../hooks/useAuth'
import { getProfile } from '../services/settingsClient'
import { getMyAccess } from '../services/subscriptionAccessService'
import {
  DEFAULT_ACCESS_SNAPSHOT,
  getSubscriptionStatusLabel
} from '@shared/subscription/subscriptionAccessCore.js'

/** Carrega get_my_access() + perfil (e-mail) para paywall e Configurações. */
export default function SubscriptionProvider({ children }) {
  const { isAuthenticated, user, isLoading: isAuthLoading } = useAuth()
  const [access, setAccess] = useState({ ...DEFAULT_ACCESS_SNAPSHOT })
  const [profile, setProfile] = useState(null)
  const [isFetchingAccess, setIsFetchingAccess] = useState(false)
  /** UUID do usuário para o qual `access` já foi resolvido (evita redirect prematuro). */
  const [accessUserId, setAccessUserId] = useState(null)

  const refreshSubscription = useCallback(async () => {
    if (isAuthLoading) return

    if (!isAuthenticated || !user?.id) {
      setAccess({ ...DEFAULT_ACCESS_SNAPSHOT })
      setProfile(null)
      setAccessUserId(null)
      setIsFetchingAccess(false)
      return
    }

    setIsFetchingAccess(true)

    try {
      const [accessRes, profileRes] = await Promise.all([
        getMyAccess({ force: true }),
        getProfile({ force: true })
      ])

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

      setAccessUserId(user.id)
    } finally {
      setIsFetchingAccess(false)
    }
  }, [isAuthenticated, user?.id, isAuthLoading])

  useEffect(() => {
    void refreshSubscription()
  }, [refreshSubscription])

  const isAccessReady = !isAuthenticated || !user?.id || accessUserId === user.id
  const isLoading = isAuthLoading || isFetchingAccess || !isAccessReady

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
