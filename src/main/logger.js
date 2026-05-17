/**
 * Logger module with lazy initialization
 *
 * Uses Proxy pattern to defer logger creation until app is ready
 * This avoids calling app.getPath() at module load time
 */
import winston from 'winston'
import path from 'path'
import { app } from 'electron'

// Lazy initialization - logger is created only when first used
let loggerInstance = null

function getLogDir() {
  // This will only be called after app is ready
  return path.join(app.getPath('userData'), 'logs')
}

// Formato customizado para arquivo
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return `${timestamp} [${level.toUpperCase()}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`
  })
)

// Formato para console (mais limpo)
const consoleFormat = winston.format.combine(winston.format.colorize(), winston.format.simple())

function createLogger() {
  const logDir = getLogDir()

  const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
    transports: [
      // Sempre escrever em arquivo
      new winston.transports.File({
        filename: path.join(logDir, 'error.log'),
        level: 'error',
        format: fileFormat,
        maxsize: 5242880, // 5MB
        maxFiles: 5
      }),
      new winston.transports.File({
        filename: path.join(logDir, 'combined.log'),
        format: fileFormat,
        maxsize: 5242880, // 5MB
        maxFiles: 5
      })
    ]
  })

  // Adicionar console apenas em desenvolvimento
  if (process.env.NODE_ENV !== 'production') {
    logger.add(
      new winston.transports.Console({
        format: consoleFormat
      })
    )
  }

  return logger
}

// Proxy that lazily initializes the logger on first access
const logger = new Proxy(
  {},
  {
    get(_, prop) {
      if (!loggerInstance) {
        loggerInstance = createLogger()
      }
      return typeof loggerInstance[prop] === 'function'
        ? loggerInstance[prop].bind(loggerInstance)
        : loggerInstance[prop]
    }
  }
)

export default logger
