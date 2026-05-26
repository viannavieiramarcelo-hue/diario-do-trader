/** Identificadores de plano SaaS (espelham profiles.plan). */
export const PLAN_IDS = Object.freeze({
  FREE: 'free',
  PRO: 'pro'
})

/** Chaves de feature flags derivadas do plano. */
export const FEATURE_KEYS = Object.freeze({
  ATLAS_ANALYZE: 'atlas_analyze',
  ATLAS_CHAT: 'atlas_chat',
  ATLAS_REPORT: 'atlas_report',
  IMPORT_PROFIT_CSV: 'import_profit_csv',
  EXPORT_JSON: 'export_json',
  TRADE_MEDIA: 'trade_media'
})

const ALL_FEATURES_TRUE = Object.freeze({
  [FEATURE_KEYS.ATLAS_ANALYZE]: true,
  [FEATURE_KEYS.ATLAS_CHAT]: true,
  [FEATURE_KEYS.ATLAS_REPORT]: true,
  [FEATURE_KEYS.IMPORT_PROFIT_CSV]: true,
  [FEATURE_KEYS.EXPORT_JSON]: true,
  [FEATURE_KEYS.TRADE_MEDIA]: true
})

/**
 * Catálogo de planos — fonte única para UI e documentação.
 * Limites atlasDailyLimits: reservados para futuro Pro com IA hospedada na plataforma (pós-MVP).
 */
export const PLAN_CATALOG = Object.freeze({
  [PLAN_IDS.FREE]: Object.freeze({
    id: PLAN_IDS.FREE,
    label: 'Gratuito',
    description: 'Diário completo com ATLAS via sua chave Google (AI Studio).',
    features: Object.freeze({
      [FEATURE_KEYS.ATLAS_ANALYZE]: true,
      [FEATURE_KEYS.ATLAS_CHAT]: true,
      [FEATURE_KEYS.ATLAS_REPORT]: true,
      [FEATURE_KEYS.IMPORT_PROFIT_CSV]: false,
      [FEATURE_KEYS.EXPORT_JSON]: true,
      [FEATURE_KEYS.TRADE_MEDIA]: true
    }),
    atlasDailyLimits: Object.freeze({
      analyze: 5,
      chat: 10,
      report: 2
    })
  }),
  [PLAN_IDS.PRO]: Object.freeze({
    id: PLAN_IDS.PRO,
    label: 'Pro',
    description: 'Importação Profit CSV e recursos Pro (IA inclusa da plataforma em versões futuras).',
    features: ALL_FEATURES_TRUE,
    atlasDailyLimits: Object.freeze({
      analyze: 50,
      chat: 100,
      report: 10
    })
  })
})

export const PLAN_FEATURE_ROWS = Object.freeze([
  {
    key: FEATURE_KEYS.ATLAS_ANALYZE,
    label: 'Análise de narrativa (ATLAS)',
    free: 'Sua chave Google',
    pro: 'Sua chave Google'
  },
  {
    key: FEATURE_KEYS.ATLAS_CHAT,
    label: 'Chat ATLAS',
    free: 'Sua chave Google',
    pro: 'Sua chave Google'
  },
  {
    key: FEATURE_KEYS.ATLAS_REPORT,
    label: 'Relatório semanal ATLAS',
    free: 'Sua chave Google',
    pro: 'Sua chave Google'
  },
  {
    key: FEATURE_KEYS.IMPORT_PROFIT_CSV,
    label: 'Importar Profit CSV',
    free: false,
    pro: true
  },
  {
    key: FEATURE_KEYS.EXPORT_JSON,
    label: 'Exportar backup JSON',
    free: true,
    pro: true
  },
  {
    key: FEATURE_KEYS.TRADE_MEDIA,
    label: 'Imagens nos trades',
    free: true,
    pro: true
  }
])

/**
 * @param {unknown} planId
 * @returns {'free' | 'pro'}
 */
export function normalizePlanId(planId) {
  const normalized = typeof planId === 'string' ? planId.trim().toLowerCase() : ''
  if (normalized === PLAN_IDS.PRO) return PLAN_IDS.PRO
  return PLAN_IDS.FREE
}

/**
 * @param {unknown} planId
 */
export function getPlanDefinition(planId) {
  return PLAN_CATALOG[normalizePlanId(planId)]
}

/**
 * @param {unknown} planId
 */
export function getPlanFeatures(planId) {
  return getPlanDefinition(planId).features
}

/**
 * @param {unknown} planId
 * @param {string} featureKey
 */
export function hasPlanFeature(planId, featureKey) {
  return Boolean(getPlanFeatures(planId)[featureKey])
}

/**
 * @param {unknown} planId
 */
export function getAtlasDailyLimitsForPlan(planId) {
  return getPlanDefinition(planId).atlasDailyLimits
}

/**
 * @param {unknown} planId
 */
export function getPlanLabel(planId) {
  return getPlanDefinition(planId).label
}

/**
 * Mensagem curta quando uma feature está bloqueada no plano atual.
 * @param {unknown} planId
 * @param {string} featureKey
 */
export function getPlanFeatureLockMessage(planId, featureKey) {
  const plan = getPlanDefinition(planId)

  if (featureKey === FEATURE_KEYS.IMPORT_PROFIT_CSV) {
    return `Importação Profit CSV disponível no plano Pro. Você está no plano ${plan.label}.`
  }

  return `Recurso indisponível no plano ${plan.label}.`
}
