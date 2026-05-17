/**
 * Módulo de Banco de Dados
 *
 * Gerencia conexão SQLite e sistema de migrations.
 * Usa bancos de dados separados para desenvolvimento e produção.
 *
 * REFACTORED: Uses lazy initialization to avoid calling app.getPath()
 * at module load time (which crashes on Electron 38 + Node 22)
 *
 * IMPORTANTE: use `await initializeDatabase()` no arranque do app antes de
 * qualquer outro módulo que faça queries. O callback `async` do node-sqlite3
 * não espera por Promises — operações enfileiradas podiam correr antes das
 * migrations e gerar "no such column" (ex.: atlas_analysis).
 *
 * @module database
 */

import sqlite3 from 'sqlite3'
import path from 'path'
import { app } from 'electron'
import { applyMigrations } from './database/migrationSystem.js'
import migrations from './database/migrations/index.js'
import logger from './logger.js'

const verboseSqlite3 = sqlite3.verbose()

// Lazy-initialized values (set on first access/connect)
let _dbPath = null
let _isDev = null

// Getter for dbPath - only evaluates when called (after app is ready)
function getDbPath() {
  if (_dbPath === null) {
    const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged
    const dbName = isDev ? 'diario_dev.db' : 'diario.db'
    _dbPath = path.join(app.getPath('userData'), dbName)
    _isDev = isDev
  }
  return _dbPath
}

// Export for external use (backward compatibility)
export const dbPath = new Proxy(
  {},
  {
    get: (target, prop) => {
      // When dbPath is accessed as a string (e.g., in template literals),
      // we return the actual path
      const realPath = getDbPath()
      if (prop === Symbol.toPrimitive || prop === 'toString' || prop === 'valueOf') {
        return () => realPath
      }
      return realPath[prop]
    },
    // Make it behave like a string
    [Symbol.toPrimitive]: () => getDbPath()
  }
)

// Instância interna do banco de dados (mutável)
let dbInstance = null
/** Promise única: abre ficheiro + aplica migrations até ao fim */
let openAndMigratePromise = null
let schemaReady = false

/**
 * Abre SQLite, corre PRAGMAs e aplica migrations (callback síncrono + serialize;
 * nunca usar callback `async` aqui — o driver não espera pela Promise).
 */
function openAndMigrate() {
  const realDbPath = getDbPath()
  logger.info(`Ambiente: ${_isDev ? 'DESENVOLVIMENTO' : 'PRODUÇÃO'}`)
  logger.info(`Banco de dados: ${realDbPath}`)

  return new Promise((resolve, reject) => {
    dbInstance = new verboseSqlite3.Database(realDbPath, (openErr) => {
      if (openErr) {
        logger.error('Erro ao abrir o banco de dados:', openErr.message)
        dbInstance = null
        return reject(openErr)
      }

      dbInstance.serialize(() => {
        dbInstance.run('PRAGMA foreign_keys = ON')
        dbInstance.run('PRAGMA journal_mode = WAL', (pragmaErr) => {
          if (pragmaErr) {
            logger.warn('PRAGMA journal_mode:', pragmaErr.message)
          }

          applyMigrations(migrations)
            .then((result) => {
              logger.info(`Migrations concluídas: ${JSON.stringify(result)}`)
              schemaReady = true
              resolve(result)
            })
            .catch((migrationErr) => {
              logger.error('Erro no sistema de migrations:', migrationErr)
              schemaReady = false
              reject(migrationErr)
            })
        })
      })
    })
  })
}

/**
 * Garante BD aberto e migrations aplicadas. Idempotente após sucesso.
 * Usar no `app.whenReady()` antes de preferências/backup e nos helpers IPC.
 */
export async function initializeDatabase() {
  if (schemaReady && dbInstance) {
    return
  }
  if (!openAndMigratePromise) {
    openAndMigratePromise = openAndMigrate().catch((err) => {
      openAndMigratePromise = null
      schemaReady = false
      throw err
    })
  }
  await openAndMigratePromise
}

// Proxy para permitir troca dinâmica da instância sem quebrar referências
const db = new Proxy(
  {},
  {
    get: (target, prop) => {
      if (!dbInstance) {
        return undefined
      }
      const value = dbInstance[prop]
      return typeof value === 'function' ? value.bind(dbInstance) : value
    }
  }
)

/**
 * Exporta instância do banco de dados (PROXY)
 *
 * @type {sqlite3.Database}
 */
export default db

/**
 * Alias semântico — espera o mesmo que initializeDatabase()
 */
export const whenDatabaseReady = initializeDatabase

/**
 * Fecha conexão com o banco de dados e limpa instância
 *
 * @returns {Promise<void>}
 */
export function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (!dbInstance) {
      openAndMigratePromise = null
      schemaReady = false
      return resolve()
    }

    dbInstance.close((err) => {
      if (err) {
        logger.error('Erro ao fechar banco de dados:', err)
        reject(err)
      } else {
        dbInstance = null
        openAndMigratePromise = null
        schemaReady = false
        resolve()
      }
    })
  })
}

/**
 * Reabre a conexão com o banco de dados (útil após restauração de backup)
 */
export async function reopenDatabase() {
  if (dbInstance) return
  logger.info('Reabrindo banco de dados...')
  await initializeDatabase()
  logger.info('Banco de dados reconectado com sucesso')
}

/**
 * Calcula hash de estado do banco de dados para detecção de mudanças
 * Usado pelo sistema de backup inteligente para evitar backups redundantes
 *
 * @returns {Promise<string|null>} Hash do estado atual (tradeCount_lastModified)
 */
export function getDatabaseStateHash() {
  return new Promise((resolve) => {
    if (!dbInstance) return resolve(null)

    dbInstance.get(
      `
      SELECT 
        (SELECT COUNT(*) FROM trades) as tradeCount,
        (SELECT MAX(updated_at) FROM trades) as lastModified,
        (SELECT COUNT(*) FROM darf_payments) as darfCount
    `,
      (err, row) => {
        if (err) {
          logger.error('Erro ao calcular hash de estado:', err)
          return resolve(null)
        }
        const hash = `${row?.tradeCount || 0}_${row?.lastModified || 0}_${row?.darfCount || 0}`
        resolve(hash)
      }
    )
  })
}
