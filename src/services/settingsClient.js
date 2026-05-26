/**
 * Facade de configurações via Supabase.
 */

import { settingsService } from './settingsService.js'

export const settingsClient = settingsService

export const getProfile = (...args) => settingsClient.getProfile(...args)
export const getSetting = (...args) => settingsClient.get(...args)
export const setSetting = (...args) => settingsClient.set(...args)
export const getAllSettings = (...args) => settingsClient.getAll(...args)
export const resetSettings = (...args) => settingsClient.reset(...args)

/** Formato plano: { success, account_capital, ... }. */
export async function getAllFlat() {
  const res = await settingsClient.getAll()
  if (!res?.success) return res
  return { success: true, ...res.data }
}

/** Formato plano: { success, key, value }. */
export async function setFlat(key, value) {
  const res = await settingsClient.set(key, value)
  if (!res?.success) return res
  return { success: true, key, value: res.data?.value ?? value }
}
