/**
 * Cliente unificado da aplicação (Supabase / web SaaS).
 */

import { supabaseAdapter } from './supabaseAdapter.js'

/** Instância singleton do adapter Supabase. */
export const api = supabaseAdapter
