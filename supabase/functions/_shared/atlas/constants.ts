export const ATLAS_FIELD_LIMITS = {
  contexto_texto: 700,
  execucao_texto: 500,
  aprendizado_texto: 500
} as const

export const ATLAS_SETUP_VOCAB_KEY = 'atlas_setup_vocabulary'
export const ATLAS_GEMINI_KEY_PREF = 'gemini_api_key'
export const ATLAS_MODEL = 'gemini-2.5-flash'
export const MAX_VOCAB_ENTRIES = 80
export const MAX_ALIASES_PER_SETUP = 8
export const MAX_SETUPS_FROM_HISTORY = 50
export const ATLAS_DAILY_TIMEZONE = 'America/Sao_Paulo'

/** Limites diários quando a chamada usa GEMINI_API_KEY da plataforma (espelham get_atlas_daily_limit). */
export const ATLAS_PLATFORM_DAILY_LIMITS = {
  free: {
    analyze: 5,
    chat: 10,
    report: 2
  },
  pro: {
    analyze: 50,
    chat: 100,
    report: 10
  }
} as const

export type SetupVocabEntry = {
  canonical: string
  aliases: string[]
  modelo_al_brooks?: string | null
}

export type SetupContext = {
  setupsFromHistory: string[]
  vocabulary: SetupVocabEntry[]
}

export type DailyTradeRow = {
  setup?: string | null
  tipo_operacao?: string | null
  contexto_mercado?: string | null
  estado_emocional?: string | null
  seguiu_plano?: boolean | null
  nota_execucao?: number | null
  modelo_al_brooks?: string | null
  contexto?: string | null
  execucao?: string | null
  aprendizado?: string | null
  datetime_saida?: string | null
}
