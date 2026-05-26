/**
 * Monitoramento frontend (Sentry) — opt-in via VITE_SENTRY_DSN.
 */

import * as Sentry from '@sentry/react'

function readEnvString(name) {
  const value = import.meta.env[name]
  return typeof value === 'string' ? value.trim() : ''
}

function shouldEnableMonitoring(dsn) {
  if (!dsn) return false
  if (import.meta.env.PROD) return true
  return readEnvString('VITE_SENTRY_ENABLED') === 'true'
}

let monitoringReady = false

export function initMonitoring() {
  const dsn = readEnvString('VITE_SENTRY_DSN')
  if (!shouldEnableMonitoring(dsn)) {
    monitoringReady = false
    return false
  }

  const environment =
    readEnvString('VITE_SENTRY_ENVIRONMENT') || import.meta.env.MODE || 'development'

  Sentry.init({
    dsn,
    environment,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: import.meta.env.PROD ? 0.1 : 1,
    sendDefaultPii: false,
    beforeSend(event) {
      if (event.user?.email) {
        delete event.user.email
      }
      return event
    }
  })

  monitoringReady = true
  return true
}

export function isMonitoringEnabled() {
  return monitoringReady
}

export function setMonitoringUser(user) {
  if (!monitoringReady || !user?.id) return
  Sentry.setUser({ id: user.id })
}

export function clearMonitoringUser() {
  if (!monitoringReady) return
  Sentry.setUser(null)
}

function normalizeError(value, fallbackMessage) {
  if (value instanceof Error) return value
  if (typeof value === 'string' && value.trim()) return new Error(value)
  if (value && typeof value === 'object' && typeof value.message === 'string') {
    return new Error(value.message)
  }
  return new Error(fallbackMessage)
}

export function captureError(error, context = {}) {
  if (!monitoringReady) return

  const normalized = normalizeError(error, 'Erro não identificado')
  Sentry.captureException(normalized, {
    extra: context.extra,
    tags: context.tags,
    contexts: context.contexts
  })
}

export function captureMessage(message, level = 'info', extra = {}) {
  if (!monitoringReady) return
  Sentry.captureMessage(message, { level, extra })
}
