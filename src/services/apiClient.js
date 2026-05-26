/**
 * Cliente unificado da aplicação (Supabase / web SaaS).
 */

import { supabaseAdapter } from './supabaseAdapter.js'

/** Instância singleton do adapter Supabase. */
export const api = supabaseAdapter

/** Metadados de runtime — app web-only. */
export const apiRuntime = {
  mode: 'web',
  isElectron: () => false,
  isWeb: () => true
}

export const getRuntime = () => 'web'
export const isElectronRuntime = () => false
export const isWebRuntime = () => true
