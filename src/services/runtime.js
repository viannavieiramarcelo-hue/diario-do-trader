/** Runtime da aplicação — web-only desde a fase 7. */

export function isElectronRuntime() {
  return false
}

export function getRuntime() {
  return 'web'
}

export function isWebRuntime() {
  return true
}
