import { useContext } from 'react'

import { PlanContext } from '../contexts/planContext'
import {
  getAtlasDailyLimitsForPlan,
  getPlanDefinition,
  getPlanFeatures,
  getPlanLabel,
  hasPlanFeature,
  PLAN_IDS
} from '@shared/plans/planCatalog.js'

const FALLBACK = {
  planId: PLAN_IDS.FREE,
  planLabel: getPlanLabel(PLAN_IDS.FREE),
  planDefinition: getPlanDefinition(PLAN_IDS.FREE),
  features: getPlanFeatures(PLAN_IDS.FREE),
  atlasDailyLimits: getAtlasDailyLimitsForPlan(PLAN_IDS.FREE),
  profile: null,
  isLoading: false,
  refreshPlan: async () => {},
  hasFeature: (featureKey) => hasPlanFeature(PLAN_IDS.FREE, featureKey),
  isPro: false,
  isFree: true
}

export function usePlan() {
  const ctx = useContext(PlanContext)
  if (!ctx) {
    return FALLBACK
  }
  return ctx
}

/**
 * @param {string} featureKey
 */
export function useFeature(featureKey) {
  const { hasFeature, planId, planLabel, isLoading } = usePlan()
  return {
    enabled: hasFeature(featureKey),
    planId,
    planLabel,
    isLoading
  }
}
