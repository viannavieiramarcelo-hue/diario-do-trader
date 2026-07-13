import {
  buildTradeReviewPayload,
  tradeHasReviewableContent
} from '../atlasTradeReview.js'

describe('atlasTradeReview', () => {
  const trade = {
    ativo: 'WIN',
    tipo_operacao: 'Compra',
    setup: 'H2',
    modelo_al_brooks: 'H2',
    contexto_mercado: 'Tendência Alta',
    estado_emocional: 'Calmo',
    seguiu_plano: 1,
    contexto: 'Pullback na EMA',
    execucao: 'Entrei no H2',
    aprendizado: 'Esperar a barra',
    atlas_analysis: 'Bom processo',
    narrativa_bruta: null
  }

  it('monta payload com diário + métricas', () => {
    const payload = buildTradeReviewPayload(trade, {
      liquido: 120.5,
      pontos: 50,
      rMultiple: 1.25,
      efficiency: 80,
      riskReward: '1:2.0',
      duration: '12m',
      isFechado: true
    })

    expect(payload.setup).toBe('H2')
    expect(payload.seguiu_plano).toBe(true)
    expect(payload.metricas.r_multiple).toBe(1.25)
    expect(payload.metricas.liquido_brl).toBe(120.5)
    expect(payload.atlas_analysis_anterior).toBe('Bom processo')
  })

  it('detecta conteúdo revisável', () => {
    expect(tradeHasReviewableContent(trade)).toBe(true)
    expect(tradeHasReviewableContent({ ativo: 'WIN' })).toBe(false)
  })
})
