/**
 * Módulo de Banco de Dados
 *
 * Gerencia conexão SQLite e sistema de migrations.
 * Usa bancos de dados separados para desenvolvimento e produção.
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

// Detecta o ambiente (development vs production)
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

// Nome do banco de dados baseado no ambiente
const dbName = isDev ? 'diario_dev.db' : 'diario.db'

// Caminho do banco de dados
const dbPath = path.join(app.getPath('userData'), dbName)

logger.info(`Ambiente: ${isDev ? 'DESENVOLVIMENTO' : 'PRODUÇÃO'}`)
logger.info(`Banco de dados: ${dbPath}`)

// Conecta ao banco de dados
const db = new verboseSqlite3.Database(dbPath, async (err) => {
  if (err) {
    logger.error('Erro ao abrir o banco de dados:', err.message)
  } else {
    // Habilita foreign keys (importante para integridade)
    db.run('PRAGMA foreign_keys = ON')

    // Habilita WAL mode para melhor performance em concorrência
    db.run('PRAGMA journal_mode = WAL')

    try {
      // Aplica migrations pendentes
      await applyMigrations(migrations)
    } catch (error) {
      logger.error('Erro no sistema de migrations:', error)
    }
  }
})

/**
 * Exporta instância do banco de dados
 *
 * @type {sqlite3.Database}
 */
export default db

/**
 * Fecha conexão com o banco de dados
 *
 * @returns {Promise<void>}
 */
export function closeDatabase() {
  return new Promise((resolve, reject) => {
    db.close((err) => {
      if (err) {
        logger.error('Erro ao fechar banco de dados:', err)
        reject(err)
      } else {
        resolve()
      }
    })
  })
}
