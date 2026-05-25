/** Limites de caracteres nos campos de diário gerados pelo ATLAS. */
export const ATLAS_FIELD_LIMITS = {
  contexto_texto: 700,
  execucao_texto: 500,
  aprendizado_texto: 500
}

export const ATLAS_SETUP_VOCAB_KEY = 'atlas_setup_vocabulary'
export const ATLAS_GEMINI_KEY_PREF = 'gemini_api_key'

export const ATLAS_MODEL = 'gemini-2.5-flash'

export const MAX_VOCAB_ENTRIES = 80
export const MAX_ALIASES_PER_SETUP = 8
export const MAX_SETUPS_FROM_HISTORY = 50

/** Fuso usado para “trades de hoje” no contexto diário (B3). */
export const ATLAS_DAILY_TIMEZONE = 'America/Sao_Paulo'
