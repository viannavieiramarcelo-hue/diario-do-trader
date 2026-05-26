import { captureError } from '../lib/monitoring'

const isDev = process.env.NODE_ENV !== 'production'

function writeConsole(level, message, meta) {
  if (!isDev) return

  const prefix = `[${level.toUpperCase()}] ${message}`
  if (level === 'error') {
    console.error(prefix, meta)
    return
  }
  if (level === 'warn') {
    console.warn(prefix, meta)
    return
  }
  if (level === 'debug') {
    console.debug(prefix, meta)
    return
  }
  console.log(prefix, meta)
}

function toError(message, meta) {
  if (meta?.error instanceof Error) return meta.error
  if (typeof message === 'string' && message.trim()) return new Error(message)
  return new Error('Erro não identificado')
}

const logger = {
  info: (message, meta = {}) => {
    writeConsole('info', message, meta)
  },
  warn: (message, meta = {}) => {
    writeConsole('warn', message, meta)
  },
  error: (message, meta = {}) => {
    writeConsole('error', message, meta)
    captureError(toError(message, meta), { extra: meta })
  },
  debug: (message, meta = {}) => {
    writeConsole('debug', message, meta)
  }
}

export default logger
