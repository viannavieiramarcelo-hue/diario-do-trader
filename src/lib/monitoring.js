/**
 * Monitoramento frontend (Sentry) — opt-in via VITE_SENTRY_DSN.
 * @sentry/react é carregado sob demanda (dynamic import) quando o DSN está ativo.
 */

let sentryModule = null
let monitoringReady = false
let initPromise = null

function readEnvString(name) {
  const value = import.meta.env[name]
  return typeof value === 'string' ? value.trim() : ''
}

function shouldEnableMonitoring(dsn) {
  if (!dsn) return false
  if (import.meta.env.PROD) return true
  return readEnvString('VITE_SENTRY_ENABLED') === 'true'
}

async function loadSentryModule() {
  if (sentryModule) return sentryModule
  sentryModule = await import('@sentry/react')
  return sentryModule
}

export function initMonitoring() {
  if (initPromise) return initPromise

  const dsn = readEnvString('VITE_SENTRY_DSN')
  if (!shouldEnableMonitoring(dsn)) {
    monitoringReady = false
    initPromise = Promise.resolve(false)
    return initPromise
  }

  initPromise = (async () => {
    const Sentry = await loadSentryModule()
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
  })()

  return initPromise
}

export function isMonitoringEnabled() {
  return monitoringReady
}

export function setMonitoringUser(user) {
  if (!monitoringReady || !sentryModule || !user?.id) return
  sentryModule.setUser({ id: user.id })
}

export function clearMonitoringUser() {
  if (!monitoringReady || !sentryModule) return
  sentryModule.setUser(null)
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
  if (!monitoringReady || !sentryModule) return

  const normalized = normalizeError(error, 'Erro não identificado')
  sentryModule.captureException(normalized, {
    extra: context.extra,
    tags: context.tags,
    contexts: context.contexts
  })
}

export function captureMessage(message, level = 'info', extra = {}) {
  if (!monitoringReady || !sentryModule) return
  sentryModule.captureMessage(message, { level, extra })
}
