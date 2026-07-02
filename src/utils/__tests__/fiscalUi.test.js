import { resolveCompetenceStatus } from '../fiscalUi'

describe('resolveCompetenceStatus()', () => {
  const baseMonth = {
    monthKey: '2026-06',
    darfAPagar: 0,
    lucroLiquido: 311.9,
    swingTradeIsento: false,
    dayTrade: { lucroLiquido: 311.9, prejuizoAcumulado: 18586.54 },
    swingTrade: { tradesCount: 0, lucroLiquido: 0 }
  }

  it('returns Compensado when profit exists but DARF is zero', () => {
    const result = resolveCompetenceStatus(baseMonth, [])
    expect(result).toEqual({ code: 'COMPENSADO', label: 'Compensado' })
  })

  it('does not return Pendente when DARF is zero', () => {
    const result = resolveCompetenceStatus(baseMonth, [])
    expect(result.code).not.toBe('PENDENTE')
  })

  it('returns Pendente only when DARF is due and unpaid', () => {
    const month = { ...baseMonth, darfAPagar: 120, lucroLiquido: 800 }
    const result = resolveCompetenceStatus(month, [])
    expect(result).toEqual({ code: 'PENDENTE', label: 'Pendente' })
  })

  it('returns Pago when DARF was paid', () => {
    const month = { ...baseMonth, darfAPagar: 120 }
    const payments = [{ month_key: '2026-06', tipo: 'DAY_TRADE', status: 'PAGO' }]
    const result = resolveCompetenceStatus(month, payments)
    expect(result).toEqual({ code: 'PAGO', label: 'Pago' })
  })

  it('returns Acumulado for loss months without DARF', () => {
    const month = { ...baseMonth, lucroLiquido: -500, darfAPagar: 0 }
    const result = resolveCompetenceStatus(month, [])
    expect(result).toEqual({ code: 'ACUMULADO', label: 'Acumulado' })
  })

  it('returns Isento for swing-exempt profitable months', () => {
    const month = {
      ...baseMonth,
      lucroLiquido: 400,
      swingTradeIsento: true,
      swingTrade: { tradesCount: 2, lucroLiquido: 400 }
    }
    const result = resolveCompetenceStatus(month, [])
    expect(result).toEqual({ code: 'ISENTO', label: 'Isento' })
  })
})
