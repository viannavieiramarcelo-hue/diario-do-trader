/** Mock Jest — apiClient usa supabaseAdapter mockado (sem import.meta). */

import { supabaseAdapter } from './supabaseAdapter.js'

export const api = supabaseAdapter
