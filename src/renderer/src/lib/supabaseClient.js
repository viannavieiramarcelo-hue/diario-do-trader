/**
 * Cliente Supabase para o renderer (Web / futuro SaaS).
 *
 * Variáveis lidas via Vite (prefixo VITE_):
 * - VITE_SUPABASE_URL
 * - VITE_SUPABASE_ANON_KEY
 *
 * Copie .env.example → .env e preencha com o projeto de desenvolvimento.
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** true quando URL e anon key estão definidos (útil no adapter Electron/Web). */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(
    '[supabase] VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY ausentes. ' +
      'Copie .env.example para .env e crie o projeto em https://supabase.com/dashboard'
  )
}

/**
 * Instância singleton. Com env ausente, createClient recebe strings vazias —
 * chamadas falham até .env ser configurado (comportamento esperado na Fase 1).
 */
export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
})
