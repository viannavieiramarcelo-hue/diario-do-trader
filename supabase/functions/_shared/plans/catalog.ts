/** Catálogo de planos — espelha src/shared/plans/planCatalog.js */

export const PLAN_IDS = {
  FREE: 'free',
  PRO: 'pro'
} as const

export type PlanId = (typeof PLAN_IDS)[keyof typeof PLAN_IDS]

export const FEATURE_KEYS = {
  ATLAS_ANALYZE: 'atlas_analyze',
  ATLAS_CHAT: 'atlas_chat',
  ATLAS_REPORT: 'atlas_report',
  IMPORT_PROFIT_CSV: 'import_profit_csv',
  EXPORT_JSON: 'export_json',
  TRADE_MEDIA: 'trade_media'
} as const

export type FeatureKey = (typeof FEATURE_KEYS)[keyof typeof FEATURE_KEYS]

export type PlanFeatures = Record<FeatureKey, boolean>

export type AtlasDailyLimits = {
  analyze: number
  chat: number
  report: number
}

export type PlanDefinition = {
  id: PlanId
  label: string
  features: PlanFeatures
  atlasDailyLimits: AtlasDailyLimits
}

const ALL_FEATURES_TRUE: PlanFeatures = {
  atlas_analyze: true,
  atlas_chat: true,
  atlas_report: true,
  import_profit_csv: true,
  export_json: true,
  trade_media: true
}

export const PLAN_CATALOG: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    label: 'Gratuito',
    features: {
      atlas_analyze: true,
      atlas_chat: true,
      atlas_report: true,
      import_profit_csv: false,
      export_json: true,
      trade_media: true
    },
    atlasDailyLimits: {
      analyze: 5,
      chat: 10,
      report: 2
    }
  },
  pro: {
    id: 'pro',
    label: 'Pro',
    features: ALL_FEATURES_TRUE,
    atlasDailyLimits: {
      analyze: 50,
      chat: 100,
      report: 10
    }
  }
}

export function normalizePlanId(planId: unknown): PlanId {
  const normalized = typeof planId === 'string' ? planId.trim().toLowerCase() : ''
  if (normalized === PLAN_IDS.PRO) return PLAN_IDS.PRO
  return PLAN_IDS.FREE
}

export function getPlanDefinition(planId: unknown): PlanDefinition {
  return PLAN_CATALOG[normalizePlanId(planId)]
}

export function hasPlanFeature(planId: unknown, featureKey: FeatureKey): boolean {
  return Boolean(getPlanDefinition(planId).features[featureKey])
}

export function getAtlasDailyLimitsForPlan(planId: unknown): AtlasDailyLimits {
  return getPlanDefinition(planId).atlasDailyLimits
}
