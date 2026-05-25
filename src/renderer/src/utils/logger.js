const logger = {
  info: (message, meta = {}) => {
    if (import.meta.env.DEV) {
      console.log(`[INFO] ${message}`, meta)
    }
    window.api?.log?.('info', message, meta)
  },
  warn: (message, meta = {}) => {
    if (import.meta.env.DEV) {
      console.warn(`[WARN] ${message}`, meta)
    }
    window.api?.log?.('warn', message, meta)
  },
  error: (message, meta = {}) => {
    if (import.meta.env.DEV) {
      console.error(`[ERROR] ${message}`, meta)
    }
    window.api?.log?.('error', message, meta)
  },
  debug: (message, meta = {}) => {
    if (import.meta.env.DEV) {
      console.debug(`[DEBUG] ${message}`, meta)
    }
    // Debug logs might be verbose, maybe only send to main in DEV or if configured
    if (import.meta.env.DEV) {
      window.api?.log?.('debug', message, meta)
    }
  }
}

export default logger
