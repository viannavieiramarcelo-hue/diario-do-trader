export const ATLAS_FIELD_LIMITS = {
  contexto_texto: 700,
  execucao_texto: 500,
  aprendizado_texto: 500
} as const

export const ATLAS_SETUP_VOCAB_KEY = 'atlas_setup_vocabulary'
export const ATLAS_GEMINI_KEY_PREF = 'gemini_api_key'
/** BYOK — tier gratuito AI Studio: ~20 requisições/dia (ver ATLAS_BYOK_* no frontend). */
export const ATLAS_MODEL = 'gemini-2.5-flash'
export const MAX_VOCAB_ENTRIES = 80
export const MAX_ALIASES_PER_SETUP = 8
export const MAX_SETUPS_FROM_HISTORY = 50
export const ATLAS_DAILY_TIMEZONE = 'America/Sao_Paulo'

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
  modelo_al_brooks?: string | null
  contexto?: string | null
  execucao?: string | null
  aprendizado?: string | null
  datetime_saida?: string | null
}

/** Contexto do dia para o ATLAS: trades fechados + debrief O(1). */
export type DailyContext = {
  trades: DailyTradeRow[]
  dayNote: string | null
}
