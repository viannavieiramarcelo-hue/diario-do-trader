import { api } from '../services/apiClient'

const isDev = process.env.NODE_ENV !== 'production'

const logger = {
  info: (message, meta = {}) => {
    if (isDev) {
      console.log(`[INFO] ${message}`, meta)
    }
    api.log('info', message, meta)
  },
  warn: (message, meta = {}) => {
    if (isDev) {
      console.warn(`[WARN] ${message}`, meta)
    }
    api.log('warn', message, meta)
  },
  error: (message, meta = {}) => {
    if (isDev) {
      console.error(`[ERROR] ${message}`, meta)
    }
    api.log('error', message, meta)
  },
  debug: (message, meta = {}) => {
    if (isDev) {
      console.debug(`[DEBUG] ${message}`, meta)
      api.log('debug', message, meta)
    }
  }
}

export default logger
