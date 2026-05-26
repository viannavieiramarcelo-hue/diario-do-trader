import {
  FEATURE_KEYS,
  getAtlasDailyLimitsForPlan,
  getPlanDefinition,
  getPlanLabel,
  hasPlanFeature,
  normalizePlanId,
  PLAN_CATALOG,
  PLAN_FEATURE_ROWS,
  PLAN_IDS
} from '@shared/plans/planCatalog.js'

describe('planCatalog', () => {
  it('normaliza planos desconhecidos para free', () => {
    expect(normalizePlanId('enterprise')).toBe(PLAN_IDS.FREE)
    expect(normalizePlanId(null)).toBe(PLAN_IDS.FREE)
  })

  it('bloqueia import Profit CSV no plano free', () => {
    expect(hasPlanFeature(PLAN_IDS.FREE, FEATURE_KEYS.IMPORT_PROFIT_CSV)).toBe(false)
    expect(hasPlanFeature(PLAN_IDS.PRO, FEATURE_KEYS.IMPORT_PROFIT_CSV)).toBe(true)
  })

  it('mantém limites atlasDailyLimits para uso futuro (plataforma pós-MVP)', () => {
    expect(getAtlasDailyLimitsForPlan(PLAN_IDS.FREE).analyze).toBe(5)
    expect(getAtlasDailyLimitsForPlan(PLAN_IDS.PRO).analyze).toBe(50)
  })

  it('descreve ATLAS via chave Google do usuário na tabela de features', () => {
    const atlasRow = PLAN_FEATURE_ROWS.find((row) => row.key === FEATURE_KEYS.ATLAS_ANALYZE)
    expect(atlasRow.free).toBe('Sua chave Google')
    expect(atlasRow.pro).toBe('Sua chave Google')
  })

  it('mantém catálogo free/pro com labels', () => {
    expect(getPlanLabel(PLAN_IDS.FREE)).toBe('Gratuito')
    expect(getPlanDefinition(PLAN_IDS.PRO).label).toBe('Pro')
    expect(Object.keys(PLAN_CATALOG)).toEqual([PLAN_IDS.FREE, PLAN_IDS.PRO])
  })
})
