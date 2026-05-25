/**
 * Cliente unificado da aplicação.
 * Electron → preload (`window.api`); Web → Supabase adapter (stubs → implementação real).
 */

import { electronAdapter } from './electronAdapter.js'
import { supabaseAdapter } from './supabaseAdapter.js'
import { getRuntime, isElectronRuntime, isWebRuntime } from './runtime.js'

function resolveAdapter() {
  return getRuntime() === 'electron' ? electronAdapter : supabaseAdapter
}

/** Instância singleton do adapter ativo. */
export const api = resolveAdapter()

/** Metadados úteis para UI condicional (import CSV, backup local, etc.). */
export const apiRuntime = {
  get mode() {
    return getRuntime()
  },
  isElectron: isElectronRuntime,
  isWeb: isWebRuntime
}

export { getRuntime, isElectronRuntime, isWebRuntime } from './runtime.js'
