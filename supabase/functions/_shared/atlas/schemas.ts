export const ANALYZE_TRADE_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    atlas_analysis: { type: 'STRING' },
    modelo_al_brooks: { type: 'STRING' },
    contexto_mercado: {
      type: 'STRING',
      enum: ['Tendência Alta', 'Tendência Baixa', 'Lateral', 'Abertura']
    },
    estado_emocional: {
      type: 'STRING',
      enum: ['Calmo', 'Ansioso', 'Eufórico', 'Medo', 'Tilt']
    },
    seguiu_plano: { type: 'BOOLEAN' },
    setup: { type: 'STRING' },
    setup_termos_narrativa: { type: 'STRING' },
    direcao: {
      type: 'STRING',
      enum: ['Compra', 'Venda']
    },
    contexto_texto: { type: 'STRING' },
    execucao_texto: { type: 'STRING' },
    aprendizado_texto: { type: 'STRING' }
  },
  required: [
    'atlas_analysis',
    'modelo_al_brooks',
    'contexto_mercado',
    'estado_emocional',
    'seguiu_plano',
    'contexto_texto',
    'execucao_texto',
    'aprendizado_texto'
  ]
}

export const WEEKLY_REPORT_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    executive_summary: { type: 'STRING' },
    strengths: { type: 'ARRAY', items: { type: 'STRING' } },
    weaknesses: { type: 'ARRAY', items: { type: 'STRING' } },
    psychological_feedback: { type: 'STRING' },
    action_plan: { type: 'ARRAY', items: { type: 'STRING' } },
    rating: { type: 'NUMBER' }
  },
  required: [
    'title',
    'executive_summary',
    'strengths',
    'weaknesses',
    'psychological_feedback',
    'action_plan',
    'rating'
  ]
}

/** Revisão mentor de um trade já registrado (diário + métricas). */
export const TRADE_REVIEW_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    mentor_feedback: { type: 'STRING' },
    coerencia: { type: 'STRING' },
    regra_acionavel: { type: 'STRING' },
    processo_nota: { type: 'NUMBER' }
  },
  required: ['mentor_feedback', 'coerencia', 'regra_acionavel', 'processo_nota']
}
