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
export const dbPath = path.join(app.getPath('userData'), dbName)

logger.info(`Ambiente: ${isDev ? 'DESENVOLVIMENTO' : 'PRODUÇÃO'}`)
logger.info(`Banco de dados: ${dbPath}`)

// Instância interna do banco de dados (mutável)
let dbInstance = null

// Função para estabelecer conexão
const connect = () => {
    dbInstance = new verboseSqlite3.Database(dbPath, async (err) => {
      if (err) {
        logger.error('Erro ao abrir o banco de dados:', err.message)
      } else {
        // Habilita foreign keys (importante para integridade)
        dbInstance.run('PRAGMA foreign_keys = ON')

        // Habilita WAL mode para melhor performance em concorrência
        dbInstance.run('PRAGMA journal_mode = WAL')

        try {
          // Aplica migrations pendentes
          await applyMigrations(migrations)
        } catch (error) {
          logger.error('Erro no sistema de migrations:', error)
        }
      }
    })
}

// Inicializa a primeira conexão
connect()

// Proxy para permitir troca dinâmica da instância sem quebrar referências
const db = new Proxy({}, {
  get: (target, prop) => {
    if (!dbInstance) {
       // Se tentar acessar fechado, tenta reconectar ou erro.
       // Para backup, esperado que esteja fechado em momentos específicos.
       return undefined 
    }
    const value = dbInstance[prop]
    return typeof value === 'function' ? value.bind(dbInstance) : value
  }
})

/**
 * Exporta instância do banco de dados (PROXY)
 *
 * @type {sqlite3.Database}
 */
export default db

/**
 * Fecha conexão com o banco de dados e limpa instância
 *
 * @returns {Promise<void>}
 */
export function closeDatabase() {
  return new Promise((resolve, reject) => {
    if (!dbInstance) return resolve()
    
    dbInstance.close((err) => {
      if (err) {
        logger.error('Erro ao fechar banco de dados:', err)
        reject(err)
      } else {
        dbInstance = null // Limpa referência
        resolve()
      }
    })
  })
}

/**
 * Reabre a conexão com o banco de dados (útil após restauração de backup)
 */
export function reopenDatabase() {
    if (dbInstance) return // Já aberto
    connect()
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
    
    dbInstance.get(`
      SELECT 
        (SELECT COUNT(*) FROM trades) as tradeCount,
        (SELECT MAX(updated_at) FROM trades) as lastModified,
        (SELECT COUNT(*) FROM darf_payments) as darfCount
    `, (err, row) => {
      if (err) {
        logger.error('Erro ao calcular hash de estado:', err)
        return resolve(null)
      }
      const hash = `${row?.tradeCount || 0}_${row?.lastModified || 0}_${row?.darfCount || 0}`
      resolve(hash)
    })
  })
}
