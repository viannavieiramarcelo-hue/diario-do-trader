import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

import {
  ATLAS_DAILY_TIMEZONE,
  ATLAS_SETUP_VOCAB_KEY,
  MAX_SETUPS_FROM_HISTORY,
  type DailyContext,
  type DailyTradeRow,
  type SetupContext,
  type SetupVocabEntry
} from './atlas/constants.ts'

function readJsonArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

function todayDateKeyInTimezone(timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date())
}

export async function getSetupContextForAtlas(
  supabase: SupabaseClient,
  userId: string
): Promise<SetupContext> {
  const { data: tradeRows, error: tradesError } = await supabase
    .from('trades')
    .select('setup')
    .eq('user_id', userId)
    .not('setup', 'is', null)
    .neq('setup', '')

  if (tradesError) {
    throw new Error(tradesError.message || 'Falha ao carregar setups do diário.')
  }

  const counts = new Map<string, { setup: string; count: number }>()
  for (const row of tradeRows ?? []) {
    const setup = row.setup?.trim()
    if (!setup) continue
    const key = setup.toUpperCase()
    const existing = counts.get(key)
    if (existing) {
      existing.count += 1
    } else {
      counts.set(key, { setup, count: 1 })
    }
  }

  const setupsFromHistory = [...counts.values()]
    .sort((a, b) => b.count - a.count || a.setup.localeCompare(b.setup))
    .slice(0, MAX_SETUPS_FROM_HISTORY)
    .map((item) => item.setup)

  const { data: prefRow, error: prefError } = await supabase
    .from('user_preferences')
    .select('value')
    .eq('user_id', userId)
    .eq('key', ATLAS_SETUP_VOCAB_KEY)
    .maybeSingle()

  if (prefError) {
    throw new Error(prefError.message || 'Falha ao carregar vocabulário ATLAS.')
  }

  const vocabulary = readJsonArray<SetupVocabEntry>(prefRow?.value)

  return { setupsFromHistory, vocabulary }
}

export async function getDailyContextForAtlas(
  supabase: SupabaseClient,
  userId: string
): Promise<DailyContext> {
  const todayKey = todayDateKeyInTimezone(ATLAS_DAILY_TIMEZONE)

  const [tradesResult, debriefResult] = await Promise.all([
    supabase
      .from('trades')
      .select(
        'setup, tipo_operacao, contexto_mercado, estado_emocional, seguiu_plano, modelo_al_brooks, contexto, execucao, aprendizado, datetime_saida'
      )
      .eq('user_id', userId)
      .not('datetime_saida', 'is', null)
      .like('datetime_saida', `${todayKey}%`)
      .order('datetime_saida', { ascending: true }),
    supabase
      .from('day_debriefs')
      .select('nota_dia')
      .eq('user_id', userId)
      .eq('date_key', todayKey)
      .maybeSingle()
  ])

  const trades = tradesResult.error ? [] : ((tradesResult.data ?? []) as DailyTradeRow[])
  const rawNote = debriefResult.error ? null : debriefResult.data?.nota_dia
  const dayNote =
    typeof rawNote === 'string' && rawNote.trim().length > 0 ? rawNote.trim() : null

  return { trades, dayNote }
}

export async function persistAtlasSetupVocabulary(
  supabase: SupabaseClient,
  userId: string,
  vocabulary: SetupVocabEntry[]
): Promise<void> {
  const { error } = await supabase.from('user_preferences').upsert(
    {
      user_id: userId,
      key: ATLAS_SETUP_VOCAB_KEY,
      value: vocabulary
    },
    { onConflict: 'user_id,key' }
  )

  if (error) {
    throw new Error(error.message || 'Falha ao salvar vocabulário ATLAS.')
  }
}
