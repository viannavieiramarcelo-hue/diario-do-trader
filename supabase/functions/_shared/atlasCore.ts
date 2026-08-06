import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

import { ATLAS_FIELD_LIMITS } from './atlas/constants.ts'
import {
  buildAnalyzeTradePrompt,
  buildChatSystemInstruction,
  buildTradeReviewPrompt,
  buildWeeklyReportPrompt,
  CHAT_MODEL_ACK
} from './atlas/prompts.ts'
import {
  ANALYZE_TRADE_RESPONSE_SCHEMA,
  TRADE_REVIEW_RESPONSE_SCHEMA,
  WEEKLY_REPORT_RESPONSE_SCHEMA
} from './atlas/schemas.ts'
import { mergeSetupIntoVocabulary, stripAtlasInternalFields } from './atlas/setupMemory.ts'
import { truncateAtlasField } from './atlas/truncate.ts'
import {
  getDailyContextForAtlas,
  getSetupContextForAtlas,
  persistAtlasSetupVocabulary
} from './atlasContext.ts'
import { generateJsonContent, generateTextContent } from './gemini.ts'

type AnalyzeResult = Record<string, unknown> & {
  contexto_texto?: string
  execucao_texto?: string
  aprendizado_texto?: string
  setup?: string
  setup_termos_narrativa?: string
  modelo_al_brooks?: string
}

type ChatHistoryItem = {
  role: 'user' | 'model'
  text: string
}

export async function analyzeTradeNarrative(
  supabase: SupabaseClient,
  userId: string,
  apiKey: string,
  narrativaBruta: string
) {
  const [setupContext, dailyContext] = await Promise.all([
    getSetupContextForAtlas(supabase, userId),
    getDailyContextForAtlas(supabase, userId)
  ])

  const prompt = buildAnalyzeTradePrompt(narrativaBruta, setupContext, dailyContext)
  const parsed = await generateJsonContent<AnalyzeResult>({
    apiKey,
    prompt,
    responseSchema: ANALYZE_TRADE_RESPONSE_SCHEMA,
    temperature: 0.35
  })

  parsed.contexto_texto = truncateAtlasField(
    parsed.contexto_texto,
    ATLAS_FIELD_LIMITS.contexto_texto
  )
  parsed.execucao_texto = truncateAtlasField(
    parsed.execucao_texto,
    ATLAS_FIELD_LIMITS.execucao_texto
  )
  parsed.aprendizado_texto = truncateAtlasField(
    parsed.aprendizado_texto,
    ATLAS_FIELD_LIMITS.aprendizado_texto
  )

  const nextVocabulary = mergeSetupIntoVocabulary(setupContext.vocabulary, parsed)
  await persistAtlasSetupVocabulary(supabase, userId, nextVocabulary)

  return stripAtlasInternalFields(parsed)
}

export type GenerateWeeklyReportOptions = {
  windowLabel?: string
  previousReports?: unknown[]
}

export async function generateWeeklyReport(
  apiKey: string,
  statsPayload: Record<string, unknown>,
  options: GenerateWeeklyReportOptions = {}
) {
  const prompt = buildWeeklyReportPrompt(statsPayload, {
    windowLabel: options.windowLabel,
    previousReports: options.previousReports
  })
  return generateJsonContent<Record<string, unknown>>({
    apiKey,
    prompt,
    responseSchema: WEEKLY_REPORT_RESPONSE_SCHEMA,
    temperature: 0.3
  })
}

export async function reviewTradeWithAtlas(apiKey: string, tradePayload: Record<string, unknown>) {
  const prompt = buildTradeReviewPrompt(tradePayload)
  return generateJsonContent<Record<string, unknown>>({
    apiKey,
    prompt,
    responseSchema: TRADE_REVIEW_RESPONSE_SCHEMA,
    temperature: 0.35
  })
}

export async function chatWithAtlas(
  apiKey: string,
  message: string,
  history: ChatHistoryItem[] = [],
  contextData: Record<string, unknown> = {}
) {
  const historyParam =
    history.length > 0
      ? history.map((item) => ({
          role: item.role === 'user' ? ('user' as const) : ('model' as const),
          parts: [{ text: item.text }]
        }))
      : []

  return generateTextContent({
    apiKey,
    contents: [
      { role: 'user', parts: [{ text: buildChatSystemInstruction(contextData) }] },
      { role: 'model', parts: [{ text: CHAT_MODEL_ACK }] },
      ...historyParam,
      { role: 'user', parts: [{ text: message }] }
    ],
    temperature: 0.5
  })
}
