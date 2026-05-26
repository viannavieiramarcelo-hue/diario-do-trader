import { useCallback, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'

import { PlanContext } from './planContext'
import { useAuth } from '../hooks/useAuth'
import { getProfile } from '../services/settingsClient'
import {
  getAtlasDailyLimitsForPlan,
  getPlanDefinition,
  getPlanFeatures,
  getPlanLabel,
  hasPlanFeature,
  normalizePlanId,
  PLAN_IDS
} from '@shared/plans/planCatalog.js'

const DEFAULT_PLAN_STATE = {
  planId: PLAN_IDS.FREE,
  planLabel: 'Gratuito',
  planDefinition: getPlanDefinition(PLAN_IDS.FREE),
  features: getPlanFeatures(PLAN_IDS.FREE),
  atlasDailyLimits: getAtlasDailyLimitsForPlan(PLAN_IDS.FREE),
  profile: null,
  isLoading: false
}

/** Carrega profiles.plan e expõe feature flags derivadas do catálogo. */
export default function PlanProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const [planId, setPlanId] = useState(PLAN_IDS.FREE)
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  const loadPlan = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      setPlanId(PLAN_IDS.FREE)
      setProfile(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)

    try {
      const profileRes = await getProfile()
      if (profileRes?.success && profileRes.data) {
        setProfile(profileRes.data)
        setPlanId(normalizePlanId(profileRes.data.plan))
        return
      }

      setPlanId(PLAN_IDS.FREE)
      setProfile(null)
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated, user?.id])

  useEffect(() => {
    void loadPlan()
  }, [loadPlan])

  const value = useMemo(() => {
    const planDefinition = getPlanDefinition(planId)

    return {
      planId,
      planLabel: getPlanLabel(planId),
      planDefinition,
      features: getPlanFeatures(planId),
      atlasDailyLimits: getAtlasDailyLimitsForPlan(planId),
      profile,
      isLoading,
      refreshPlan: loadPlan,
      hasFeature: (featureKey) => hasPlanFeature(planId, featureKey),
      isPro: planId === PLAN_IDS.PRO,
      isFree: planId === PLAN_IDS.FREE
    }
  }, [planId, profile, isLoading, loadPlan])

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>
}

PlanProvider.propTypes = {
  children: PropTypes.node.isRequired
}

export { DEFAULT_PLAN_STATE }
