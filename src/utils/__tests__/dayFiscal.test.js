import {
  sumDayLiquidoFiscal,
  calculateDayIrrfFromNet,
  computeDayFiscalAuto,
  allocateDayIrrfToTrades
} from '../math/dayFiscal'

const baseTrade = (overrides) => ({
  tipo_operacao: 'Compra',
  preco_entrada: 100,
  preco_saida: 110,
  qtd_contratos: 1,
  valor_tick: 1,
  custo_operacional: 0,
  datetime_entrada: '2024-05-19 10:00:00',
  datetime_saida: '2024-05-19 11:00:00',
  id: 1,
  ...overrides
})

describe('dayFiscal', () => {
  it('soma líquido fiscal do dia', () => {
    const trades = [
      baseTrade({ id: 1, preco_saida: 90, custo_operacional: 0 }),
      baseTrade({ id: 2, preco_saida: 105, custo_operacional: 0 }),
      baseTrade({ id: 3, preco_saida: 115, custo_operacional: 0 })
    ]
    expect(sumDayLiquidoFiscal(trades)).toBe(10)
  })

  it('IRRF = 1% do líquido positivo do dia', () => {
    expect(calculateDayIrrfFromNet(25)).toBe(0.25)
    expect(calculateDayIrrfFromNet(-10)).toBe(0)
  })

  it('rateia IRRF só entre trades positivos', () => {
    const trades = [
      baseTrade({ id: 1, preco_saida: 90 }),
      baseTrade({ id: 2, preco_saida: 105 }),
      baseTrade({ id: 3, preco_saida: 115 })
    ]
    const map = allocateDayIrrfToTrades(trades, 0.25)
    expect(map.get(1)).toBe(0)
    expect(map.get(2) + map.get(3)).toBeCloseTo(0.25, 2)
  })

  it('computeDayFiscalAuto no exemplo do usuário (−100, +50, +75)', () => {
    const trades = [
      baseTrade({ id: 1, preco_entrada: 200, preco_saida: 100 }),
      baseTrade({ id: 2, preco_entrada: 100, preco_saida: 150 }),
      baseTrade({ id: 3, preco_entrada: 100, preco_saida: 175 })
    ]
    const { liquidoFiscalDia, irrfAuto } = computeDayFiscalAuto(trades)
    expect(liquidoFiscalDia).toBe(25)
    expect(irrfAuto).toBe(0.25)
  })
})
