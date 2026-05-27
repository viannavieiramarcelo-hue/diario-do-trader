/**
 * Facade de configurações via Supabase.
 */

import { settingsService } from './settingsService.js'

export const getProfile = (...args) => settingsService.getProfile(...args)
export const getSetting = (...args) => settingsService.get(...args)
export const setSetting = (...args) => settingsService.set(...args)

/** Formato plano: { success, account_capital, ... }. */
export async function getAllFlat() {
  const res = await settingsService.getAll()
  if (!res?.success) return res
  return { success: true, ...res.data }
}

/** Formato plano: { success, key, value }. */
export async function setFlat(key, value) {
  const res = await settingsService.set(key, value)
  if (!res?.success) return res
  return { success: true, key, value: res.data?.value ?? value }
}
