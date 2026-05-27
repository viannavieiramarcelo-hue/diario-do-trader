/** ATLAS no MVP — mentor via chave Gemini do próprio usuário (BYOK). App web/SaaS only. */

export const GOOGLE_AI_STUDIO_API_KEYS_URL = 'https://aistudio.google.com/apikey'

/** Modelo fixo nas Edge Functions ATLAS (supabase/functions/_shared/atlas/constants.ts). */
export const ATLAS_GEMINI_MODEL = 'gemini-2.5-flash'

/** Cota diária aproximada no tier gratuito do Google AI Studio para o modelo acima. */
export const ATLAS_BYOK_DAILY_REQUEST_LIMIT = 20

export const ATLAS_SETTINGS_SECTION_LABEL = 'ATLAS — chave Gemini'

export const ATLAS_BYOK_REQUIRED_MESSAGE =
  'Para usar o mentor ATLAS, configure sua API Key do Gemini em Configurações. ' +
  'Crie uma chave gratuita no Google AI Studio e cole no app.'

export const ATLAS_BYOK_QUOTA_HINT =
  `O ATLAS usa o modelo ${ATLAS_GEMINI_MODEL} via sua chave Google. ` +
  `No tier gratuito do AI Studio, a cota é de cerca de ${ATLAS_BYOK_DAILY_REQUEST_LIMIT} requisições por dia — use com parcimônia.`

export const ATLAS_BYOK_QUOTA_EXCEEDED_MESSAGE =
  `Limite diário da sua API Gemini atingido (cerca de ${ATLAS_BYOK_DAILY_REQUEST_LIMIT} req/dia no tier gratuito do ${ATLAS_GEMINI_MODEL}). ` +
  'Tente amanhã ou revise a cota no Google AI Studio.'

export const ATLAS_BYOK_QUOTA_EXCEEDED_CHAT_MESSAGE =
  `Limite da sua API Gemini atingido (cerca de ${ATLAS_BYOK_DAILY_REQUEST_LIMIT} req/dia). Tente novamente amanhã.`
