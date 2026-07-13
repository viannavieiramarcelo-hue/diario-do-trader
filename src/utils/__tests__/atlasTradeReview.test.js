import {
  buildTradeReviewPayload,
  getAtlasAnalysisPlainText,
  parseTradeAtlasReview,
  serializeTradeAtlasReview,
  tradeHasReviewableContent
} from '../atlasTradeReview.js'
import { buildAtlasTradeReviewHtml } from '../atlasReportPdf.js'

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

  it('serializa e relê a revisão completa', () => {
    const raw = serializeTradeAtlasReview(
      {
        mentor_feedback: 'Processo sólido.',
        coerencia: 'Tags batem com a narrativa.',
        regra_acionavel: 'Só entrar com H2 confirmado.',
        processo_nota: 8
      },
      { savedAt: '2026-07-13T12:00:00.000Z' }
    )

    const parsed = parseTradeAtlasReview(raw)
    expect(parsed).toMatchObject({
      mentor_feedback: 'Processo sólido.',
      coerencia: 'Tags batem com a narrativa.',
      regra_acionavel: 'Só entrar com H2 confirmado.',
      processo_nota: 8,
      saved_at: '2026-07-13T12:00:00.000Z',
      isLegacy: false
    })
    expect(getAtlasAnalysisPlainText(raw)).toBe('Processo sólido.')
  })

  it('lê texto legado como feedback do mentor', () => {
    const parsed = parseTradeAtlasReview('Feedback antigo em texto puro')
    expect(parsed).toMatchObject({
      mentor_feedback: 'Feedback antigo em texto puro',
      coerencia: '',
      regra_acionavel: '',
      isLegacy: true
    })
  })

  it('extrai mentor_feedback do JSON no payload anterior', () => {
    const stored = serializeTradeAtlasReview({
      mentor_feedback: 'Análise prévia',
      coerencia: 'Ok',
      regra_acionavel: 'Regra',
      processo_nota: 6
    })
    const payload = buildTradeReviewPayload({ ...trade, atlas_analysis: stored })
    expect(payload.atlas_analysis_anterior).toBe('Análise prévia')
  })
})

describe('buildAtlasTradeReviewHtml', () => {
  it('inclui seções da revisão do trade', () => {
    const html = buildAtlasTradeReviewHtml(
      {
        mentor_feedback: 'Mentoria clara',
        coerencia: 'Coerente',
        regra_acionavel: 'Uma regra',
        processo_nota: 7
      },
      { ativo: 'WIN', direcao: 'Compra' }
    )

    expect(html).toMatch(/Mentoria clara/)
    expect(html).toMatch(/Coerente/)
    expect(html).toMatch(/Uma regra/)
    expect(html).toMatch(/\/10 processo/)
    expect(html).toMatch(/WIN/)
  })
})
