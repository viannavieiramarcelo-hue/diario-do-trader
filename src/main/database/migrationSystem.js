/**
 * Sistema de Migrations para SQLite
 *
 * Gerencia evolução do schema do banco de dados de forma versionada,
 * rastreável e segura.
 *
 * @module database/migrationSystem
 */

import db from '../database.js'
import logger from '../logger.js'

/**
 * Tabela de controle de migrations
 * Armazena histórico de migrations aplicadas
 */
const MIGRATIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    version INTEGER UNIQUE NOT NULL,
    name TEXT NOT NULL,
    applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    checksum TEXT,
    execution_time_ms INTEGER
  )
`

/**
 * Inicializa tabela de controle de migrations
 *
 * @returns {Promise<void>}
 */
export async function initializeMigrationSystem() {
  return new Promise((resolve, reject) => {
    db.run(MIGRATIONS_TABLE, (err) => {
      if (err) {
        logger.error('Erro ao criar tabela de migrations:', err)
        reject(err)
      } else {
        logger.info('Sistema de migrations inicializado')
        resolve()
      }
    })
  })
}

/**
 * Obtém versão atual do banco de dados
 *
 * @returns {Promise<number>} Versão atual (0 se nenhuma migration aplicada)
 */
export async function getCurrentVersion() {
  return new Promise((resolve, reject) => {
    db.get('SELECT MAX(version) as current_version FROM migrations', [], (err, row) => {
      if (err) {
        reject(err)
      } else {
        resolve(row?.current_version || 0)
      }
    })
  })
}

/**
 * Registra migration aplicada
 *
 * @param {number} version - Número da versão
 * @param {string} name - Nome da migration
 * @param {string} checksum - Hash do SQL executado
 * @param {number} executionTime - Tempo de execução em ms
 * @returns {Promise<void>}
 */
export async function recordMigration(version, name, checksum, executionTime) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO migrations (version, name, checksum, execution_time_ms) 
       VALUES (?, ?, ?, ?)`,
      [version, name, checksum, executionTime],
      (err) => {
        if (err) {
          reject(err)
        } else {
          logger.info(`✓ Migration ${version} (${name}) aplicada em ${executionTime}ms`)
          resolve()
        }
      }
    )
  })
}

/**
 * Verifica se uma migration já foi aplicada
 *
 * @param {number} version - Versão a verificar
 * @returns {Promise<boolean>}
 */
export async function isMigrationApplied(version) {
  return new Promise((resolve, reject) => {
    db.get('SELECT version FROM migrations WHERE version = ?', [version], (err, row) => {
      if (err) {
        reject(err)
      } else {
        resolve(!!row)
      }
    })
  })
}

/**
 * Executa uma migration
 *
 * @param {object} migration - Objeto migration
 * @param {number} migration.version - Número da versão
 * @param {string} migration.name - Nome descritivo
 * @param {string} [migration.up] - SQL para aplicar (migrations legadas)
 * @param {(sqliteDb: import('sqlite3').Database) => Promise<void>} [migration.upFn] - alternativa idempotente
 * @param {string} migration.down - SQL para reverter (opcional)
 * @returns {Promise<void>}
 */
export async function runMigration(migration) {
  const startTime = Date.now()

  if (typeof migration.upFn === 'function') {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run('BEGIN TRANSACTION', (beginErr) => {
          if (beginErr) return reject(beginErr)

          Promise.resolve(migration.upFn(db))
            .then(() => {
              const executionTime = Date.now() - startTime
              const checksum = generateChecksum(`upFn:${migration.version}:${migration.name}`)
              return recordMigration(migration.version, migration.name, checksum, executionTime)
            })
            .then(() => {
              db.run('COMMIT', (commitErr) => {
                if (commitErr) {
                  db.run('ROLLBACK', () => reject(commitErr))
                } else {
                  resolve()
                }
              })
            })
            .catch((err) => {
              db.run('ROLLBACK', () => {
                reject(new Error(`Erro na migration ${migration.version}: ${err.message}`))
              })
            })
        })
      })
    })
  }

  if (!migration.up || typeof migration.up !== 'string') {
    return Promise.reject(
      new Error(`Migration ${migration.version} sem 'up' (SQL) nem 'upFn' válidos`)
    )
  }

  return new Promise((resolve, reject) => {
    // Inicia transação
    db.serialize(() => {
      db.run('BEGIN TRANSACTION', (err) => {
        if (err) return reject(err)

        // Executa SQL da migration (usamos exec para suportar múltiplos statements)
        db.exec(migration.up, (err) => {
          if (err) {
            // Rollback em caso de erro
            db.run('ROLLBACK', () => {
              reject(new Error(`Erro na migration ${migration.version}: ${err.message}`))
            })
            return
          }

          const executionTime = Date.now() - startTime
          const checksum = generateChecksum(migration.up)

          // Registra migration aplicada
          recordMigration(migration.version, migration.name, checksum, executionTime)
            .then(() => {
              // Commit da transação
              db.run('COMMIT', (err) => {
                if (err) {
                  db.run('ROLLBACK', () => reject(err))
                } else {
                  resolve()
                }
              })
            })
            .catch((err) => {
              db.run('ROLLBACK', () => reject(err))
            })
        })
      })
    })
  })
}

/**
 * Gera checksum de uma string SQL
 *
 * @param {string} sql - SQL para gerar checksum
 * @returns {string} Hash MD5-like
 */
function generateChecksum(sql) {
  // Implementação simples de hash
  let hash = 0
  for (let i = 0; i < sql.length; i++) {
    const char = sql.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  return Math.abs(hash).toString(16)
}

/**
 * Aplica todas as migrations pendentes
 *
 * @param {Array<object>} migrations - Array de migrations ordenadas
 * @returns {Promise<{applied: number, skipped: number, errors: number}>}
 */
export async function applyMigrations(migrations) {
  await initializeMigrationSystem()

  const currentVersion = await getCurrentVersion()
  logger.info(`Versão atual do banco: ${currentVersion}`)

  const pendingMigrations = migrations
    .filter((m) => m.version > currentVersion)
    .sort((a, b) => a.version - b.version)

  if (pendingMigrations.length === 0) {
    logger.info('Nenhuma migration pendente')
    return { applied: 0, skipped: migrations.length, errors: 0 }
  }

  logger.info(`${pendingMigrations.length} migration(s) pendente(s)`)

  let applied = 0
  let errors = 0

  for (const migration of pendingMigrations) {
    try {
      logger.info(`Aplicando migration ${migration.version}: ${migration.name}...`)
      await runMigration(migration)
      applied++
    } catch (error) {
      logger.error(`Erro na migration ${migration.version}:`, error)
      errors++
      break // Para na primeira migration que falhar
    }
  }

  return {
    applied,
    skipped: migrations.length - pendingMigrations.length,
    errors
  }
}

/**
 * Lista todas as migrations aplicadas
 *
 * @returns {Promise<Array<object>>}
 */
export async function listAppliedMigrations() {
  return new Promise((resolve, reject) => {
    db.all('SELECT * FROM migrations ORDER BY version ASC', [], (err, rows) => {
      if (err) {
        reject(err)
      } else {
        resolve(rows || [])
      }
    })
  })
}
