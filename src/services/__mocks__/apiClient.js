/** Mock Jest — apiClient usa supabaseAdapter mockado (sem import.meta). */

import { supabaseAdapter } from './supabaseAdapter.js'

export const api = supabaseAdapter

export const apiRuntime = {
  mode: 'web',
  isElectron: () => false,
  isWeb: () => true
}

export const getRuntime = () => 'web'
export const isElectronRuntime = () => false
export const isWebRuntime = () => true
