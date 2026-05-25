/**
 * Override opcional de runtime (Vite substitui import.meta.env em build).
 * Em Jest, use VITE_APP_RUNTIME no ambiente ou o mock de apiClient.
 */

export function isElectronRuntime() {
  if (typeof navigator === 'undefined') return false
  return /Electron/i.test(navigator.userAgent)
}

function readForcedRuntime() {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_RUNTIME) {
    return import.meta.env.VITE_APP_RUNTIME
  }
  if (typeof process !== 'undefined' && process.env.VITE_APP_RUNTIME) {
    return process.env.VITE_APP_RUNTIME
  }
  return undefined
}

export function getRuntime() {
  const forced = readForcedRuntime()
  if (forced === 'electron' || forced === 'web') return forced
  return isElectronRuntime() ? 'electron' : 'web'
}

export function isWebRuntime() {
  return getRuntime() === 'web'
}
