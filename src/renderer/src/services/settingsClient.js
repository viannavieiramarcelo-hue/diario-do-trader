/**
 * Facade de configurações — Electron (IPC) ou Supabase (web).
 */

import { electronAdapter } from './electronAdapter.js'
import { isWebRuntime } from './runtime.js'
import { settingsService } from './settingsService.js'

function resolveSettingsApi() {
  if (isWebRuntime()) {
    return settingsService
  }

  return {
    getProfile: async () => ({
      success: false,
      message: 'Perfil indisponível no modo desktop.'
    }),
    get: (key) => electronAdapter.settings.get(key),
    set: (key, value) => electronAdapter.settings.set(key, value),
    getAll: () => electronAdapter.settings.getAll(),
    reset: () => electronAdapter.settings.reset()
  }
}

export const settingsClient = resolveSettingsApi()

export const getProfile = (...args) => settingsClient.getProfile(...args)
export const getSetting = (...args) => settingsClient.get(...args)
export const setSetting = (...args) => settingsClient.set(...args)
export const getAllSettings = (...args) => settingsClient.getAll(...args)
export const resetSettings = (...args) => settingsClient.reset(...args)

/** Formato plano igual ao IPC Electron: { success, account_capital, ... }. */
export async function getAllFlat() {
  const res = await settingsClient.getAll()
  if (!res?.success) return res
  return { success: true, ...res.data }
}

/** Formato plano igual ao IPC Electron: { success, key, value }. */
export async function setFlat(key, value) {
  const res = await settingsClient.set(key, value)
  if (!res?.success) return res
  return { success: true, key, value: res.data?.value ?? value }
}
